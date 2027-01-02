import { on } from '../../events.js'
import { renderHtmlBall } from '../../main.js'
import { ws } from '../../socket.js'
import { state } from '../../state.js'
import { startRender, stopRender } from './render.js'

const WINNER_FALLBACK = { color: 17, eyes: 8, mouth: 3 }

const renderPlayerBall = (container, player, size) => {
    renderHtmlBall(container, player?.color, player?.eyes, player?.mouth, size)
}

const renderWinList = (container, wins) => {
    const entries = Array.isArray(wins) ? wins : Object.entries(wins ?? {})
    container.replaceChildren()

    for (const [id, count] of entries) {
        const item = document.createElement('li')
        const ball = document.createElement('div')
        const countText = document.createElement('p')
        countText.textContent = count

        item.append(ball, countText)
        container.appendChild(item)
        renderPlayerBall(ball, state.playersInfo[id], '4rem')
    }
}

export const initWinScreen = () => {
    const returnButton = document.querySelector('#return-to-lobby')
    const winScreen = document.querySelector('#win-screen')
    const winText = winScreen.querySelector('h1')
    const winnerAvatar = document.querySelector('#winner-avatar')
    const playerWins = document.querySelector('#player-wins')

    winScreen.classList.add('hidden')

    returnButton.addEventListener('click', () => {
        ws.send(JSON.stringify({ type: 'return_room_to_lobby' }))
    })

    on('round_end', (data) => {
        const winner = state.playersInfo[data.winner]
        renderPlayerBall(winnerAvatar, winner ?? WINNER_FALLBACK, '8rem')
        winText.textContent = winner ? `${winner.username} wins!` : 'No one wins.'
        renderWinList(playerWins, data.wins)
        winScreen.classList.remove('hidden')
    })

    on('round_start', () => {
        winScreen.classList.add('hidden')
        startRender()
    })

    on('back_to_lobby', () => stopRender())

    on('ownership_update', (data) => {
        returnButton.classList.toggle('hidden', !data.is_owner)
    })
}
