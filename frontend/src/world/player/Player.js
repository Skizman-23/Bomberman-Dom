export class Player {
    #lives = 3
    #alive = true
    #speed = 1
    #bombs = 1
    #flameRange = 1

    constructor(id, nickname, x, y) {
        this.id = id
        this.nickname = nickname
        this.x = x
        this.y = y
        this.prevX = x
        this.prevY = y
        this.serverX = x
        this.serverY = y
        this.facing = 'down'
        this.lastMoveAt = 0
        this.hitUntil = 0
    }

    get lives() { return this.#lives }
    get alive() { return this.#alive }
    get speed() { return this.#speed }
    get bombs() { return this.#bombs }
    get flameRange() { return this.#flameRange }

    isMovingAt(now) {
        return this.#alive && (now - this.lastMoveAt) < 115
    }

    isHitAt(now) {
        return this.#alive && now < this.hitUntil
    }

    get isMoving() {
        return this.isMovingAt(performance.now())
    }

    get isHit() {
        return this.isHitAt(performance.now())
    }

    setFacing(dx, dy) {
        if (dx !== 0) {
            this.facing = dx > 0 ? 'right' : 'left'
        } else if (dy !== 0) {
            this.facing = dy > 0 ? 'down' : 'up'
        }
    }

    capturePrev() {
        this.prevX = this.x
        this.prevY = this.y
    }

    // Online mode: buffer authoritative server position, then interpolate per fixed tick.
    updatePosition(x, y) {
        const dx = x - this.serverX
        const dy = y - this.serverY
        if (dx !== 0 || dy !== 0) {
            this.setFacing(dx, dy)
            this.lastMoveAt = performance.now()
        }
        this.serverX = x
        this.serverY = y
        if (Math.hypot(x - this.x, y - this.y) > 40) {
            this.x = x
            this.y = y
            this.prevX = x
            this.prevY = y
        }
    }

    syncTowardServer() {
        const dx = this.serverX - this.x
        const dy = this.serverY - this.y
        if (dx === 0 && dy === 0) return
        if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
            this.x = this.serverX
            this.y = this.serverY
            return
        }
        this.x += dx * 0.65
        this.y += dy * 0.65
    }

    setServerState(lives, alive) {
        if (lives < this.#lives && alive) {
            this.hitUntil = performance.now() + 1200
        }
        this.#lives = lives
        this.#alive = alive
    }

    setStats(stats) {
        if (stats.lives !== undefined) this.#lives = stats.lives
        if (stats.alive !== undefined) this.#alive = stats.alive
        if (stats.speed !== undefined) this.#speed = stats.speed
        if (stats.bombs !== undefined) this.#bombs = stats.bombs
        if (stats.flameRange !== undefined) this.#flameRange = stats.flameRange
    }
}
