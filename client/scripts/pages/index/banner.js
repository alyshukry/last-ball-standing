import { AVATAR_EYES, AVATAR_MOUTHS, renderHtmlBall, SPRITE_SIZE } from '../../main.js'
import { randomIndex } from '../../utils.js'

const BANNER_BALL_COUNT = 9
const BANNER_BALL_SCALE = 1.5
const COMPACT_BALL_SCALE = 0.95
const COMPACT_BREAKPOINT = '(max-width: 1000px)' // keep in sync with the CSS media query
const DEFAULT_BANNER_COLORS = [0, 2, 4, 5, 7, 9, 11, 13, 15]

const renderRandomBall = (ball, color, size) => {
    renderHtmlBall(ball, color, randomIndex(AVATAR_EYES), randomIndex(AVATAR_MOUTHS), size)
}

const createBannerBalls = (
    container,
    count,
    size = `${SPRITE_SIZE}px`,
    colors = DEFAULT_BANNER_COLORS
) => {
    container.replaceChildren()

    for (let i = 0; i < count; i++) {
        const ball = document.createElement('div')
        ball.className = 'ball'
        container.appendChild(ball)

        const color = colors[i]
        renderRandomBall(ball, color, size)
        ball.onclick = () => renderRandomBall(ball, color, size)
    }
}

export const initBanner = () => {
    const banner = document.querySelector('#banner')
    const bannerImage = banner.querySelector('img')
    let lastBannerKey = null

    const buildBanner = () => {
        const compact = matchMedia(COMPACT_BREAKPOINT).matches
        const size = compact
            ? bannerImage.getBoundingClientRect().height * COMPACT_BALL_SCALE
            : banner.getBoundingClientRect().width / (BANNER_BALL_COUNT * BANNER_BALL_SCALE)

        const key = `${compact}-${Math.round(size)}`
        if (key === lastBannerKey || size === 0) return
        lastBannerKey = key

        if (compact) {
            createBannerBalls(
                banner.querySelector('#single-banner-ball-container'),
                1,
                `${size}px`,
                [5]
            )
        } else {
            createBannerBalls(
                banner.querySelector('#banner-balls-container'),
                BANNER_BALL_COUNT,
                `${size}px`
            )
        }
    }

    new ResizeObserver(buildBanner).observe(banner)
}
