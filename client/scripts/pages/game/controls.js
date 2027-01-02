import { ws } from '../../socket.js'
import { isMobileOS } from '../../utils.js'

const keys = new Set()
const touch = { x: 0, y: 0 }

const send = (data) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'input', ...data }))
}

export const initControls = () => {
    setInterval(() => {
        let x = keys.has('d') - keys.has('a')
        let y = keys.has('s') - keys.has('w')
        if (touch.x || touch.y) ({ x, y } = touch)
        if (x || y) send({ x, y })
    }, 1000 / 60)

    window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase()
        keys.add(key)
        if (key === ' ') send({ move: 'jump' })
    })
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
    window.addEventListener('blur', () => keys.clear())

    initDpad()
    initJump()
    if (isMobileOS()) document.querySelector('#touch-controls').classList.remove('hidden')

    for (const el of document.querySelectorAll('#touch-controls, canvas')) {
        for (const type of ['touchstart', 'touchend']) {
            el.addEventListener(type, (e) => e.preventDefault(), { passive: false })
        }
    }
}

const initDpad = () => {
    const dpad = document.querySelector('#dpad')
    const buttons = dpad.querySelectorAll('.control-button')
    let pointer = null

    const set = (x, y) => {
        touch.x = x
        touch.y = y
        buttons.forEach((b) => {
            b.classList.toggle('active', +b.dataset.x === x && +b.dataset.y === y)
        })
    }

    const update = (e) => {
        const r = dpad.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        if (Math.hypot(dx, dy) < r.width * 0.12) return set(0, 0) // dead zone

        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
        set(Math.round(Math.cos(angle)), Math.round(Math.sin(angle)))
    }

    dpad.addEventListener('pointerdown', (e) => {
        if (pointer !== null) return
        pointer = e.pointerId
        dpad.setPointerCapture(pointer) // keep tracking if the thumb slides off
        update(e)
    })
    dpad.addEventListener('pointermove', (e) => {
        if (e.pointerId === pointer) update(e)
    })
    const release = (e) => {
        if (e.pointerId !== pointer) return
        pointer = null
        set(0, 0)
    }
    dpad.addEventListener('pointerup', release)
    dpad.addEventListener('pointercancel', release)
    dpad.addEventListener('lostpointercapture', release)
}

const initJump = () => {
    const jump = document.querySelector('#jump-control')
    jump.addEventListener('pointerdown', () => {
        jump.classList.add('active')
        send({ move: 'jump' })
    })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
        jump.addEventListener(type, () => jump.classList.remove('active'))
}
