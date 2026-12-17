const DIR_VECTORS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const ZERO_DIR = { dx: 0, dy: 0 };

function keyToDir(key) {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    default:
      return null;
  }
}

export class Input {
  constructor() {
    this.dirStack = [];
    this.bomb = false;

    document.addEventListener('keydown', (event) => {
      if (isTextField(event.target)) return;

      if (event.key === ' ') {
        event.preventDefault();
        this.bomb = true;
        return;
      }

      const dir = keyToDir(event.key);
      if (dir) {
        if (event.key.startsWith('Arrow')) event.preventDefault();
        if (!this.dirStack.includes(dir)) {
          this.dirStack.push(dir);
        }
      }
    });

    document.addEventListener('keyup', (event) => {
      if (isTextField(event.target)) return;

      const dir = keyToDir(event.key);
      if (dir) {
        const idx = this.dirStack.indexOf(dir);
        if (idx !== -1) this.dirStack.splice(idx, 1);
      }
    });

    window.addEventListener('blur', () => this.reset());
  }

  getDirection() {
    const len = this.dirStack.length;
    if (len === 0) return ZERO_DIR;
    return DIR_VECTORS[this.dirStack[len - 1]];
  }

  consumeBomb() {
    const bomb = this.bomb;
    this.bomb = false;
    return bomb;
  }

  reset() {
    this.dirStack.length = 0;
    this.bomb = false;
  }
}

function isTextField(target) {
  return Boolean(
    target?.closest?.("input, textarea, select, [contenteditable='true']"),
  );
}
