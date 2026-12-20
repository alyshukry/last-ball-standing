import { ws } from '../../socket.js'

const keyMap = { w: true, a: true, s: true, d: true, ' ': true }
const keysPressed = new Set()

export const initControls = () => {
    setInterval(() => {
        let x = 0, y = 0
        if (keysPressed.has('w')) y -= 1
        if (keysPressed.has('s')) y += 1
        if (keysPressed.has('a')) x -= 1
        if (keysPressed.has('d')) x += 1

        if ((x !== 0 || y !== 0) && ws?.readyState === WebSocket.OPEN)
            ws.send(JSON.stringify({ type: 'input', x, y }))
    }, 1000 / 60)

    window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase()
        if (keyMap[key]) keysPressed.add(key)
        if (key === ' ' && ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'input', move: 'jump' }))
        }
    })
    window.addEventListener('keyup', (e) => keysPressed.delete(e.key.toLowerCase()))
}
