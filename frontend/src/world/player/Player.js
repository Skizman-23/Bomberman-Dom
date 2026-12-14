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
        this.renderX = x
        this.renderY = y
        this.facing = 'down'
        this.lastMoveAt = 0
        this.hitUntil = 0
    }

    get lives() { return this.#lives }
    get alive() { return this.#alive }
    get speed() { return this.#speed }
    get bombs() { return this.#bombs }
    get flameRange() { return this.#flameRange }

    get isMoving() {
        return this.#alive && (performance.now() - this.lastMoveAt) < 115
    }

    get isHit() {
        return this.#alive && performance.now() < this.hitUntil
    }

    setFacing(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) {
            this.facing = dx > 0 ? 'right' : 'left'
        } else if (dy !== 0) {
            this.facing = dy > 0 ? 'down' : 'up'
        }
    }

    updatePosition(x, y) {
        const dx = x - this.x
        const dy = y - this.y
        if (dx !== 0 || dy !== 0) {
            this.setFacing(dx, dy)
            this.lastMoveAt = performance.now()
        }
        if (Math.hypot(x - this.renderX, y - this.renderY) > 40) {
            this.renderX = x
            this.renderY = y
        }
        this.x = x
        this.y = y
    }

    updateVisual(step) {
        const dx = this.x - this.renderX
        const dy = this.y - this.renderY
        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
            this.renderX = this.x
            this.renderY = this.y
            return
        }
        const alpha = 1 - Math.exp(-0.48 * (step / 16.67))
        this.renderX += dx * alpha
        this.renderY += dy * alpha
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
