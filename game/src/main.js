// Main: canvas setup, game loop, screen transitions.

import { VIEW_W, VIEW_H } from './config.js';
import { Input } from './input.js';
import { Game } from './world.js';
import { Shots } from './shots.js';
import { render } from './render.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const input = new Input();
const game = new Game();
const shots = new Shots();

const demo = new URLSearchParams(location.search).has('demo');
if (demo) game.startDemo();

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Screen transitions: Space or Enter starts / restarts.
  if (game.state === 'title' && (input.justPressed('Space') || input.justPressed('Enter'))) {
    game.state = 'play';
  } else if ((game.state === 'win' || game.state === 'lose') && (input.justPressed('Space') || input.justPressed('Enter'))) {
    game.reset();
    game.state = 'play';
  }

  if (game.state === 'play') {
    game.step(dt, input);
    shots.exhaust(game.ship, dt);
    shots.update(dt);
  }

  // The demo flag drifts the ship gently so screenshots show mid-flight motion.
  if (demo && game.state === 'play') {
    game.ship.vx *= 0.995;
    game.ship.vy *= 0.995;
  }

  const viewCtx = ctx;
  const scaleX = viewCtx.canvas.width / VIEW_W;
  const scaleY = viewCtx.canvas.height / VIEW_H;
  viewCtx.save();
  viewCtx.scale(scaleX, scaleY);
  render(viewCtx, game, shots, now);
  viewCtx.restore();

  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
