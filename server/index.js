import cors from 'cors'
import express from 'express'
import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pinoHttp from 'pino-http'
import roomsRouter from './routes/rooms.routes.js'
import { initSocket } from './socket.js'
import { logger } from './utils/logger.js'

const PORT = process.env.PORT || 8000

const app = express()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
app.use(express.static(path.join(__dirname, '../client')))

app.use(cors())
app.use(
    pinoHttp({
        logger,
        serializers: {
            req: (req) => ({
                method: req.method,
                url: req.url.split('?')[0],
                socketAddress: req.remoteAddress,
            }),
            res: (res) => ({ statusCode: res.statusCode }),
        },
        customSuccessMessage: (req, res, time) =>
            `${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${time}ms ${req.socket?.remoteAddress ?? req.ip ?? 'unknown'}:${req.socket?.remotePort ?? 'unknown'}`,
        customErrorMessage: (req, res, err) =>
            `${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${err.message} ${req.socket?.remoteAddress ?? req.ip ?? 'unknown'}:${req.socket?.remotePort ?? 'unknown'}`,
    })
)
app.use(express.json())

app.use('/rooms', roomsRouter)

const server = app.listen(PORT, () => {
    logger.info({ port: PORT }, 'SERVER ONLINE')
})

initSocket(server)
