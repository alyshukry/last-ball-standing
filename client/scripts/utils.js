export const randomIndex = (max) => Math.floor(Math.random() * max)

export const isMobileOS = () => {
    if (navigator.userAgentData) {
        return navigator.userAgentData.mobile
    }
    // fallback
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    )
}
