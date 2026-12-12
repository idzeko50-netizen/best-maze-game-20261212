// Keyboard and mouse, translated into intentions the game state reads:
// a walk direction, held tools, and one-shot presses (start, chalk, mute).

const WALK_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.presses = [];
    this.clicks = [];
    this.mouse = { x: 0, y: 0, inside: false };

    window.addEventListener('keydown', (e) => {
      if (WALK_KEYS[e.code] || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.presses.push(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.inside = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.clicks.push({
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      });
    });
  }

  walkDirection() {
    let x = 0, y = 0;
    for (const code of this.held) {
      const d = WALK_KEYS[code];
      if (d) { x += d[0]; y += d[1]; }
    }
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  compassHeld() { return this.held.has('KeyC') || this.held.has('KeyQ'); }

  takePresses() { const p = this.presses; this.presses = []; return p; }
  takeClicks() { const c = this.clicks; this.clicks = []; return c; }
}
