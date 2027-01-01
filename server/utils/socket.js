import { getSocketServer } from '../socket.js'
import { logger } from './logger.js'

export const send = (socket, data) => {
    const level = data.type === 'state' ? 'trace' : 'debug'
    logger[level]({ playerId: socket.id, type: data.type }, '->')
    socket.send(JSON.stringify(data))
}

export const parse = (data) => {
    return JSON.parse(data.toString())
}

export const broadcastToRoom = (roomId, data) => {
    for (const client of getSocketServer().clients)
        if (client.room === roomId)
            client.send(JSON.stringify(data))
}