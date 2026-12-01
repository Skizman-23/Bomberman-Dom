// Unified keyboard + mobile touch input handler

export class Input {
  constructor() {
    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false,
    };

    this.touch = {
      up: false,
      down: false,
      left: false,
      right: false,
    };

    this.hOrder = [];
    this.vOrder = [];
    this.bomb = false;
    this.detonate = false;

    const pushDir = (order, dir) => {
      const idx = order.indexOf(dir);
      if (idx !== -1) order.splice(idx, 1);
      order.push(dir);
    };

    const removeDir = (order, dir) => {
      const idx = order.indexOf(dir);
      if (idx !== -1) order.splice(idx, 1);
    };

    this._pushDir = pushDir;
    this._removeDir = removeDir;

    document.addEventListener('keydown', (event) => {
      if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) {
        return;
      }

      switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (!this.keys.up) pushDir(this.vOrder, 'up');
          this.keys.up = true;
          event.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (!this.keys.down) pushDir(this.vOrder, 'down');
          this.keys.down = true;
          event.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (!this.keys.left) pushDir(this.hOrder, 'left');
          this.keys.left = true;
          event.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (!this.keys.right) pushDir(this.hOrder, 'right');
          this.keys.right = true;
          event.preventDefault();
          break;
        case ' ':
          event.preventDefault();
          if (!event.repeat) this.bomb = true;
          break;
        case 'e':
        case 'E':
        case 'Shift':
          if (!event.repeat) this.detonate = true;
          break;
      }
    });

    document.addEventListener('keyup', (event) => {
      switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          this.keys.up = false;
          if (!this.touch.up) removeDir(this.vOrder, 'up');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          this.keys.down = false;
          if (!this.touch.down) removeDir(this.vOrder, 'down');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          this.keys.left = false;
          if (!this.touch.left) removeDir(this.hOrder, 'left');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          this.keys.right = false;
          if (!this.touch.right) removeDir(this.hOrder, 'right');
          break;
      }
    });

    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  setTouchDirection(dir, active) {
    if (dir in this.touch) {
      const next = Boolean(active);
      this.touch[dir] = next;
      const order = dir === 'left' || dir === 'right' ? this.hOrder : this.vOrder;
      if (next) {
        this._pushDir(order, dir);
      } else if (!this.keys[dir]) {
        this._removeDir(order, dir);
      }
    }
  }

  triggerBomb() {
    this.bomb = true;
  }

  triggerDetonate() {
    this.detonate = true;
  }

  getDirection() {
    const right = this.keys.right || this.touch.right;
    const left = this.keys.left || this.touch.left;
    const down = this.keys.down || this.touch.down;
    const up = this.keys.up || this.touch.up;

    let dx = 0;
    if (left && right) {
      const last = this.hOrder[this.hOrder.length - 1];
      dx = last === 'left' ? -1 : 1;
    } else if (right) {
      dx = 1;
    } else if (left) {
      dx = -1;
    }

    let dy = 0;
    if (up && down) {
      const last = this.vOrder[this.vOrder.length - 1];
      dy = last === 'up' ? -1 : 1;
    } else if (down) {
      dy = 1;
    } else if (up) {
      dy = -1;
    }

    return { dx, dy };
  }

  consumeBomb() {
    const bomb = this.bomb;
    this.bomb = false;
    return bomb;
  }

  consumeDetonate() {
    const det = this.detonate;
    this.detonate = false;
    return det;
  }

  reset() {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.touch.up = false;
    this.touch.down = false;
    this.touch.left = false;
    this.touch.right = false;
    this.hOrder.length = 0;
    this.vOrder.length = 0;
    this.bomb = false;
    this.detonate = false;
  }
}
