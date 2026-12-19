import { API_URL, ARENAS } from '../../main.js'
// import { joinRoom } from '...'
// import { showView } from '...'

const renderCreateRoomButton = () => {
    const button = document.createElement('button')
    button.id = 'create-room'
    button.type = 'button'
    button.textContent = 'Create room'
    button.addEventListener('click', () => button.replaceWith(renderCreateRoomForm()))
    return button
}

const renderCreateRoomForm = () => {
    const form = document.createElement('form')
    form.className = 'create-room-form'
    form.innerHTML = `
        <label for="room-name">Room name:</label>
        <input type="text" id="room-name" name="name">
        <label for="room-password">Password:</label>
        <input type="text" id="room-password" name="password" placeholder="Optional">
        <p class="form-error" role="alert" hidden></p>
        <div class="create-room-actions">
            <button type="submit" class="submit">Create</button>
            <button type="button" class="cancel">Cancel</button>
        </div>
    `

    const errorMessage = form.querySelector('.form-error')

    form.querySelector('.cancel').addEventListener('click', () => {
        form.replaceWith(renderCreateRoomButton())
    })

    form.addEventListener('submit', async (e) => {
        e.preventDefault()
        const data = new FormData(form)
        const name = data.get('name') || null
        const password = data.get('password') || null

        try {
            const res = await fetch(`${window.location.protocol}//${API_URL}/rooms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, password, arenas: ARENAS }),
            })
            if (!res.ok) throw new Error(`Server responded ${res.status}`)

            const { room, token } = await res.json()
            joinRoom(room.id, token, password)
        } catch (err) {
            console.error(err)
            errorMessage.textContent = 'Could not create the room. Try again.'
            errorMessage.hidden = false
        }
    })

    return form
}

export const initCreateRoom = () => {
    document.querySelector('#play').addEventListener('click', () => showView('rooms'))

    const actionButtons = document.querySelector('#action-buttons')
    actionButtons.replaceChild(renderCreateRoomButton(), actionButtons.querySelector('#create-room'))
}