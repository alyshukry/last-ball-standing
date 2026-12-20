
import { connectToRoom } from '../../socket.js'



export const joinRoom = async (id, token = null, password = null) => {
    try {
        await connectToRoom(
            id,
            token,
            password,
            localStorage.getItem('color') || 0,
            localStorage.getItem('eyes') || 0,
            localStorage.getItem('mouth') || 0,
            localStorage.getItem('username')
        )
        window.location.href = 'game.html'
    }
    catch (err) {
        console.log('error')
    }
}