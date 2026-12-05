// Input: keyboard state for WASD, arrows, Space, S, Enter.

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered this frame
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
  }
  key(code) { return this.down.has(code); }
  justPressed(code) { return this.pressed.has(code); }
  // Thrust axes: WAD + arrow keys (S is reserved for the scanner).
  axes() {
    const ax = (this.key('KeyD') || this.key('ArrowRight') ? 1 : 0) - (this.key('KeyA') || this.key('ArrowLeft') ? 1 : 0);
    const ay = (this.key('KeyW') || this.key('ArrowUp') ? 1 : 0) - (this.key('ArrowDown') ? 1 : 0);
    return [ax, ay];
  }
  get scanHeld() { return this.key('KeyS'); }
  endFrame() { this.pressed.clear(); }
}
