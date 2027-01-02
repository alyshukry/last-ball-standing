import { getSocketServer } from '../socket.js'
import { logger } from '../utils/logger.js'
import { send } from '../utils/socket.js'
import { killOutOfBounds } from './round.js'
import { update } from './world.js'

export const startLoop = (room) => {
    const payload = {
        type: 'state',
        players: {},
    }

    room.intervals.game = setInterval(() => {
        try {
            update(room)

            for (const [id, player] of room.players) {
                if (!player.dead) {
                    killOutOfBounds(room, id)

                    payload.players[id] = {
                        x: Math.round(player.ball.position.x),
                        y: Math.round(player.ball.position.y),
                    }
                }
            }
        } catch (err) {
            logger.error({ err, roomId: room.id }, 'GAME loop error')
        }
    }, 1000 / 60)

    room.intervals.broadcast = setInterval(() => {
        try {
            // cleanup disconnected and dead players
            for (const id in payload.players)
                if (!room.players.has(id) || room.players.get(id).dead) delete payload.players[id]

            for (const client of getSocketServer().clients) {
                if (
                    client.readyState === 1 &&
                    client.room === room.id &&
                    room.round.status !== 'LOBBY'
                )
                    send(client, payload)
            }
        } catch (err) {
            logger.error({ err, roomId: room.id }, 'BROADCAST loop error')
        }
    }, 1000 / 60)
}
