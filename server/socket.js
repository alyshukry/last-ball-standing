import { randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { handleInput } from './handlers/input.js'
import { handleJoin } from './handlers/join.js'
import { handleKick } from './handlers/kick.js'
import { handleReturnToLobby } from './handlers/returnToLobby.js'
import { handleStartGame } from './handlers/startGame.js'
import { removePlayerFromRoom } from './services/rooms.service.js'
import { AppError } from './utils/errors.js'
import { logger } from './utils/logger.js'
import { parse, send } from './utils/socket.js'

let wss
export const initSocket = (server) => {
    wss = new WebSocketServer({ server })

    wss.on('connection', (ws) => {
        ws.id = randomUUID()
        logger.info({ playerId: ws.id }, 'OPEN connection')

        ws.on('message', (data) => {
            let parsed
            try {
                parsed = parse(data)
                const level = parsed.type === 'input' ? 'trace' : 'debug'
                logger[level]({ playerId: ws.id, type: parsed.type }, '<-')

                switch (parsed.type) {
                    case 'join_room':
                        handleJoin(ws, parsed)
                        break
                    case 'input':
                        handleInput(ws, parsed)
                        break
                    case 'kick_player':
                        handleKick(ws, parsed)
                        break
                    case 'start_game':
                        handleStartGame(ws, parsed)
                        break
                    case 'return_room_to_lobby':
                        handleReturnToLobby(ws)
                        break
                }
            } catch (err) {
                const context = {
                    playerId: ws.id,
                    roomId: ws.room,
                    type: parsed?.type,
                }

                if (err instanceof AppError)
                    logger.warn({ ...context, code: err.code }, err.message)
                else logger.error({ ...context, err }, 'message handling failed')

                send(ws, { type: 'error', error: err.message, code: err.code })
                if (err.fatal) ws.close(4000, err.code || 'fatal_error')
            }
        })

        ws.on('close', (code, reason) => {
            try {
                logger.info(
                    {
                        playerId: ws.id,
                        roomId: ws.room,
                        code,
                        reason: reason.toString(),
                    },
                    'CLOSE connection'
                )
                if (!ws.room) return
                removePlayerFromRoom(ws.room, ws.id)
            } catch (err) {
                const context = { playerId: ws.id, roomId: ws.room }
                if (err instanceof AppError)
                    logger.warn({ ...context, code: err.code }, err.message)
                else logger.error({ ...context, err }, 'FAILED close connection')
            }
        })
    })

    wss.on('close', () => {})
}

export const getSocketServer = () => {
    if (!wss) throw new Error('wss not initialized')
    return wss
}
