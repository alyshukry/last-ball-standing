import { AVATAR_COLORS, AVATAR_EYES, AVATAR_MOUTHS, renderHtmlBall } from '../../main.js'
import { randomIndex } from '../../utils.js'

const AVATAR_LIMITS = {
    color: AVATAR_COLORS,
    eyes: AVATAR_EYES,
    mouth: AVATAR_MOUTHS,
}

const loadStored = (key) => {
    const value = parseInt(localStorage.getItem(key), 10)
    return Number.isNaN(value) ? randomIndex(AVATAR_LIMITS[key]) : value
}

export const initAvatar = () => {
    const avatar = {
        color: loadStored('color'),
        eyes: loadStored('eyes'),
        mouth: loadStored('mouth'),
    }

    const updateAvatar = () => {
        for (const [key, value] of Object.entries(avatar)) localStorage.setItem(key, value)
        renderHtmlBall(
            document.querySelector('#ball-preview'),
            avatar.color,
            avatar.eyes,
            avatar.mouth,
            '7rem'
        )
    }

    updateAvatar()

    document.querySelectorAll('.arrow').forEach((button) => {
        button.addEventListener('click', () => {
            const { part, dir } = button.dataset
            const max = AVATAR_LIMITS[part]
            avatar[part] = (avatar[part] + Number(dir) + max) % max
            updateAvatar()
        })
    })

    document.querySelector('#randomize-avatar').addEventListener('click', () => {
        for (const part of Object.keys(avatar)) avatar[part] = randomIndex(AVATAR_LIMITS[part])
        updateAvatar()
    })

    const usernameInput = document.querySelector('#username')
    usernameInput.value = localStorage.getItem('username') || ''
    usernameInput.addEventListener('input', () => {
        localStorage.setItem('username', usernameInput.value)
    })
}
