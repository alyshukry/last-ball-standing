import { initControls } from './pages/game/controls.js'
import { initLobby } from './pages/game/lobby.js'
import { initWinScreen } from './pages/game/winScreen.js'
import { connectToRoom } from './socket.js'

initLobby()
initWinScreen()
initControls()

const joinData = sessionStorage.getItem('roomJoinData')

if (!joinData) {
    window.location.replace('./rooms.html')
} else {
    try {
        const { room, token, password, color, eyes, mouth, username } = JSON.parse(joinData)
        connectToRoom(room, token, password, color, eyes, mouth, username).catch((error) => {
            console.error(error)
            window.location.replace('./rooms.html')
        })
    } catch (error) {
        console.error(error)
        sessionStorage.removeItem('roomJoinData')
        window.location.replace('./rooms.html')
    }
}