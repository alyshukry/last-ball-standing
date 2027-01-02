export const joinRoom = (id, token = null, password = null) => {
    try {
        sessionStorage.setItem(
            'roomJoinData',
            JSON.stringify({
                room: id,
                token,
                password,
                color: localStorage.getItem('color') || 0,
                eyes: localStorage.getItem('eyes') || 0,
                mouth: localStorage.getItem('mouth') || 0,
                username: localStorage.getItem('username'),
            })
        )
        window.location.href = './game.html'
    } catch (error) {
        console.error(error)
    }
}
