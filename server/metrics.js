import pg from 'pg'
import 'dotenv/config'
import { logger } from './utils/logger.js'

///////////////////////////////////////////////////////
// used to log game metrics for personal cv purposes //
///////////////////////////////////////////////////////

const { Pool } = pg

const PROJECT = 'last-ball-standing'

const createPool = (connectionString) =>
    new Pool({
        connectionString,
        max: 3,
        connectionTimeoutMillis: 5000,
    })

const url = process.env.METRICS_DATABASE_URL
const pool = url ? createPool(url) : null

const tasks = new Set()

async function record(name, value, data) {
    try {
        await pool.query(
            `insert into metrics (project, name, value, data) values ($1, $2, $3, $4)`,
            [PROJECT, name, value, data ? JSON.stringify(data) : null]
        )
    } catch (error) {
        logger.warn(error, 'METRICS write failed')
    }
}

export function track(name, value = null, data = null) {
    if (!pool) return

    const task = record(name, value, data)

    tasks.add(task)
    task.finally(() => tasks.delete(task))
}

export async function close() {
    await Promise.allSettled(tasks)
    await pool?.end()
}
