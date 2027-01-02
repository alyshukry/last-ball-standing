import { randomUUID } from 'node:crypto'
import Matter from 'matter-js'
import { startLoop } from '../game/loop.js'
import { checkRound, returnToLobby, startRound } from '../game/round.js'
import { addPlayer, removePlayer, setUpRoom } from '../game/world.js'
import { track } from '../metrics.js'
import { getSocketServer } from '../socket.js'
import { AppError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'
import { broadcastToRoom, send } from '../utils/socket.js'

const { Engine } = Matter

const rooms = new Map()
const randomRoomName =
    ['Red ', 'Orange ', 'Yellow ', 'Green ', 'Blue ', 'Purple ', 'Pink '][
        Math.floor(Math.random() * 7)
    ] +
    ['Cat', 'Dog', 'Dolphin', 'Frog', 'Parrot', 'Hawk', 'Snake', 'Flamingo', 'Elephant', 'Giraffe'][
        Math.floor(Math.random() * 10)
    ] +
    "'s Room"

export const createRoom = ({ name, password, arenas }) => {
    const token = randomUUID() // creator sends to server to verify room ownership on ws connection

    const room = {
        id: randomUUID(),
        name: name || randomRoomName,
        password: password || null,
        owner: null, // wait for token
        token,
        arenas,
        players: new Map(),
        timeouts: {
            inactivity: null,
            lobby: null,
            start: null,
        },
        intervals: {
            game: null,
            broadcast: null,
        },
        round: {
            status: 'LOBBY',
            number: 0,
            winner: null,
            wins: new Map(),
        },
        physics: {
            engine: Engine.create(),
            grounded: new Set(),
        },
    }
    rooms.set(room.id, room)

    setUpRoom(room)
    startLoop(room)

    const serializedRoom = serialize(room)

    logger.info({ roomId: serializedRoom }, 'CREATE room')
    track('room_created')

    return { room: serializedRoom, token }
}

export const getRooms = () => Array.from(rooms.values()).map(serialize)
export const getRoom = (id) => serialize(rooms.get(id))
export const deleteRoom = (roomId) => {
    const room = getFullRoom(roomId)
    if (!room) return

    Object.values(room.intervals).forEach(clearInterval)
    Object.values(room.timeouts).forEach(clearTimeout)

    rooms.delete(roomId)

    logger.info({ roomId: roomId }, 'DELETE room')
}

const serialize = (room) => ({
    id: room.id,
    name: room.name,
    hasPassword: !!room.password,
    owner: room.owner,
    playerCount: room.players.size,
    arenas: room.arenas,
})

export const getFullRoom = (id) => rooms.get(id)

export const addPlayerToRoom = (roomId, playerId, password, color, eyes, mouth, username) => {
    const room = rooms.get(roomId)

    if (!room) throw new AppError('Room not found', 'room_not_found', true)
    if (room.password && room.password !== password)
        throw new AppError('Incorrect room password', 'incorrect_room_password', true)

    addPlayer(room, playerId, Math.floor(Math.random() * 1000), 300, color, eyes, mouth, username)

    if (room.players.size >= 1) clearTimeout(room.timeouts.inactivity)

    return 'ok'
}

export const removePlayerFromRoom = (roomId, playerId) => {
    if (!roomId || !playerId)
        throw new AppError('Room ID and or user ID not provided', 'missing_id')

    const room = rooms.get(roomId)
    if (!room.players.get(playerId)) return

    if (!room) throw new AppError('Room not found', 'room_not_found')
    if (!room.players.get(playerId)) throw new AppError('Player does not exist', 'player_not_found')

    removePlayer(room, playerId)

    broadcastToRoom(roomId, {
        type: 'player_left',
        id: playerId,
    })

    if (playerId === room.owner) {
        room.owner = room.players.keys().next().value || null
        for (const client of getSocketServer().clients) {
            if (client.room === room.id)
                send(client, {
                    type: 'ownership_update',
                    is_owner: client.id === room.owner,
                })
        }
        logger.info({ newOwner: room.owner, roomId: roomId }, 'OWNERSHIP changed')
    }

    if (room.players.size === 1 && room.timeouts.lobby) {
        clearTimeout(room.timeouts.lobby)
        room.timeouts.lobby = null

        return
    }

    if (room.players.size === 0)
        room.timeouts.inactivity = setTimeout(
            () => {
                try {
                    logger.info({ roomId }, 'ROOM inactivity timeout')
                    deleteRoom(roomId)
                } catch (err) {
                    logger.error({ err, roomId }, 'ROOM deletion failed')
                }
            },
            5 * 60 * 1000
        )

    checkRound(room)
}

export const kickPlayerFromRoom = (roomId, playerId, ownerId) => {
    if (!roomId || !playerId || !ownerId)
        throw new AppError('Room ID and or user ID and or owner ID not provided', 'missing_id')
    const room = rooms.get(roomId)

    if (!room) throw new AppError('Room not found', 'room_not_found')
    if (!room.players.get(playerId)) throw new AppError('Player does not exist', 'player_not_found')
    if (playerId === ownerId) throw new AppError('Cannot kick self', 'invalid_kick')
    if (ownerId !== room.owner) throw new AppError('Wrong room owner ID', 'no_permission')

    for (const client of getSocketServer().clients) {
        if (client.id === playerId) {
            send(client, {
                type: 'kicked',
                by: room.players.get(ownerId).username,
            })
            removePlayerFromRoom(roomId, client.id)
            client.close(4001, 'kicked')
        }
    }
    logger.info({ kicked: playerId, kicker: ownerId }, 'KICK player')
}

export const verifyOwnerToken = (roomId, playerId, token) => {
    const room = rooms.get(roomId)

    if (!room) throw new AppError('Room not found', 'room_not_found')

    if (room.token === token) {
        room.owner = playerId
        return true
    }
    return false
}

export const startGame = (roomId, ownerId) => {
    const room = rooms.get(roomId)

    if (!room) throw new AppError('Room not found', 'room_not_found')
    if (ownerId !== room.owner) throw new AppError('User is not room owner', 'not_owner')
    if (room.timeouts.start) throw new AppError('Game is already starting', 'game_already_starting')

    const countdown = 5000

    if (room.round.status === 'LOBBY') {
        broadcastToRoom(roomId, {
            type: 'start_game_countdown',
            duration: countdown,
        })

        room.timeouts.start = setTimeout(() => {
            try {
                startRound(room, true)
                logger.info({ roomId, playerCount: room.players.size }, 'GAME started')
                room.timeouts.start = null

                track('game_started', null, { player_count: room.players.size })
            } catch (err) {
                logger.error({ err, roomId }, 'GAME start failed')
            }
        }, countdown)
    }
}

export const returnRoomToLobby = (roomId, ownerId) => {
    const room = rooms.get(roomId)

    if (!room) throw new AppError('Room not found', 'room_not_found')
    if (ownerId !== room.owner) throw new AppError('User is not room owner', 'not_owner')

    returnToLobby(room)
    logger.info({ roomId }, 'GAME returned to lobby')
}
