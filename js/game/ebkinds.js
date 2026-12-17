// Projectiles propres à chaque famille d'aliens : une forme et une couleur par famille,
// toujours avec le code « danger » du jeu (halo coloré, contour sombre, cœur blanc) pour rester lisibles.
// K : r = rayon de référence ; hr = demi-largeur mortelle ; hl = demi-longueur des tirs allongés ;
//     orient = tourné dans le sens du tir ; wide = allongé en travers ; spin = rotation (rad/s) ; col = couleur propre.
// Sprites dessinés « pointe vers le haut » (-y = sens du tir pour les tirs orientés).
import { TAU, rgba } from '../engine/math.js';
import { sprite } from '../engine/sprites.js';

const DARK = 'rgba(25,0,18,0.95)';
function halo(g, color, rx, ry = rx, a = 0.7, cy = 0) {
  const R = Math.max(rx, ry), gr = g.createRadialGradient(0, cy, 0, 0, cy, R);
  gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, cy, rx, ry, 0, 0, TAU); g.fill();
}
// remplissage blanc + contour sombre + liseré coloré
function ink(g, color, lw = 2.4) { g.strokeStyle = DARK; g.lineWidth = lw; g.stroke(); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = color; g.lineWidth = 1.1; g.stroke(); }
const S = (kind, w, h, fn) => (color) => sprite('eba' + kind + color, w, h, (g) => { g.translate(w / 2, h / 2); fn(g, color); });

export const ALIEN_EB = {
  // Globule, Rampeur : goutte d'acide avec sa traînée
  goo: { K: { r: 4.6, orient: 1, hr: 3.9, hl: 2.5, col: '#8dff4a' }, draw: S('goo', 26, 32, (g, c) => {
    halo(g, c, 9, 14, 0.7, 2);
    g.beginPath(); g.moveTo(0, 11); g.quadraticCurveTo(2.2, 5, 4.4, 0); g.arc(0, -1, 4.6, 0.2, Math.PI - 0.2, true); g.quadraticCurveTo(-2.2, 5, 0, 11); g.closePath(); ink(g, c);
    g.fillStyle = c; g.beginPath(); g.arc(0, -1, 2.4, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-1.4, -2.6, 1.1, 0, TAU); g.fill();
  }) },
  // Tournoyeur : étoile à quatre branches qui tourne sur elle-même
  star: { K: { r: 5, hr: 4.2, spin: 9, col: '#ff4fd8' }, draw: S('star', 30, 30, (g, c) => {
    halo(g, c, 13);
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? 2.6 : 8.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); ink(g, c);
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill();
  }) },
  // Scindeur : cellule qui se divise (deux noyaux)
  cell: { K: { r: 7, hr: 6.4, col: '#3cffc8' }, draw: S('cell', 34, 34, (g, c) => {
    halo(g, c, 16, 16, 0.6);
    g.beginPath(); g.ellipse(0, 0, 8.4, 7.4, 0, 0, TAU); ink(g, c, 2.8);
    g.fillStyle = rgba(c, 0.55); g.beginPath(); g.ellipse(0, 0, 6.4, 5.4, 0, 0, TAU); g.fill();
    g.fillStyle = c; for (const x of [-2.6, 2.6]) { g.beginPath(); g.arc(x, 0, 2.2, 0, TAU); g.fill(); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 5); g.stroke();
  }) },
  // Nautile : petite coquille en spirale qui roule
  spiral: { K: { r: 5, hr: 4.6, spin: -7, col: '#5aa8ff' }, draw: S('spiral', 30, 30, (g, c) => {
    halo(g, c, 13);
    g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); ink(g, c, 2.6);
    g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i * 0.42, r = 0.4 + i * 0.17; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
  }) },
  // Spectre, Phasme : feu follet (tête ronde, flamme qui traîne)
  wisp: { K: { r: 4, orient: 1, hr: 3.3, hl: 3, col: '#b89cff' }, draw: S('wisp', 26, 34, (g, c) => {
    halo(g, c, 9, 15, 0.75, 3);
    g.beginPath(); g.moveTo(0, 13); g.quadraticCurveTo(-1.5, 8, -3.5, 7); g.quadraticCurveTo(-2, 5.5, -4.4, 1); g.arc(0, -1.5, 4.4, Math.PI - 0.5, 0.5); g.quadraticCurveTo(2, 5.5, 3.5, 7); g.quadraticCurveTo(1.5, 8, 0, 13); g.closePath(); ink(g, c);
    g.fillStyle = c; g.beginPath(); g.ellipse(0, -1, 2, 2.6, 0, 0, TAU); g.fill();
  }) },
  // Méduse : anneau d'énergie
  ring: { K: { r: 5.5, hr: 5, col: '#5ae0ff' }, draw: S('ring', 30, 30, (g, c) => {
    halo(g, c, 13, 13, 0.55);
    g.strokeStyle = DARK; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 5.3, 0, TAU); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2.8; g.beginPath(); g.arc(0, 0, 5.3, 0, TAU); g.stroke();
    g.strokeStyle = c; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 7.3, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 3.3, 0, TAU); g.stroke();
  }) },
  // Mante : petite faux tranchante, en travers
  sickle: { K: { r: 5, orient: 1, wide: 1, hr: 2.6, hl: 5.5, col: '#b6ff3c' }, draw: S('sickle', 28, 24, (g, c) => {
    halo(g, c, 12, 8, 0.6);
    g.beginPath(); g.moveTo(-8, 3); g.quadraticCurveTo(0, -8.5, 8, 3); g.quadraticCurveTo(0, -2.5, -8, 3); g.closePath(); ink(g, c, 2.6);
  }) },
  // Pondeuse : œuf tacheté
  egg: { K: { r: 6.5, orient: 1, hr: 5, hl: 2.4, col: '#ff9d3c' }, draw: S('egg', 32, 34, (g, c) => {
    halo(g, c, 14, 15, 0.6);
    g.beginPath(); g.moveTo(0, -8.5); g.bezierCurveTo(6.4, -8.5, 6.6, 7.5, 0, 7.5); g.bezierCurveTo(-6.6, 7.5, -6.4, -8.5, 0, -8.5); g.closePath(); ink(g, c, 2.6);
    g.fillStyle = c; for (const [x, y, r] of [[-2, -2.5, 1.6], [2.4, 1, 1.3], [-1, 3.6, 1.1], [1.8, -4.8, 0.9]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }) },
  // Spore : boule hérissée qui tourne doucement
  spore: { K: { r: 5, hr: 4.4, spin: 3, col: '#ff6ab0' }, draw: S('spore', 30, 30, (g, c) => {
    halo(g, c, 13);
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 4.4 : 7.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); ink(g, c, 2.2);
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill();
  }) },
  // Cuirassé, Tourelle, Canon lourd : traceur d'obus (long et rapide)
  bolt: { K: { r: 3.4, orient: 1, hr: 2.6, hl: 7, col: '#ff4a3c' }, draw: S('bolt', 20, 34, (g, c) => {
    halo(g, c, 6, 15, 0.8, 3);
    g.beginPath(); g.moveTo(0, -9.5); g.quadraticCurveTo(3, -8, 3, -4); g.lineTo(3, 7); g.quadraticCurveTo(0, 9.5, -3, 7); g.lineTo(-3, -4); g.quadraticCurveTo(-3, -8, 0, -9.5); g.closePath(); ink(g, c, 2.4);
    g.fillStyle = c; g.fillRect(-3, 3.5, 6, 1.8);
  }) },
  // Émetteur IEM : paquet de données (losange qui tourne)
  bit: { K: { r: 4, hr: 3.8, spin: 4, col: '#4fffd2' }, draw: S('bit', 28, 28, (g, c) => {
    halo(g, c, 12);
    g.beginPath(); g.moveTo(0, -6.6); g.lineTo(6.6, 0); g.lineTo(0, 6.6); g.lineTo(-6.6, 0); g.closePath(); ink(g, c, 2.4);
    g.fillStyle = c; g.fillRect(-2, -2, 4, 4);
  }) },
  // Serpent : croc venimeux
  fang: { K: { r: 3.6, orient: 1, hr: 2.6, hl: 6, col: '#c06bff' }, draw: S('fang', 22, 32, (g, c) => {
    halo(g, c, 8, 14, 0.7);
    g.beginPath(); g.moveTo(0.6, -9); g.quadraticCurveTo(4.4, -1, 3.4, 7.5); g.quadraticCurveTo(0, 6, -3.4, 7.5); g.quadraticCurveTo(-3, -1, 0.6, -9); g.closePath(); ink(g, c);
    g.fillStyle = c; g.beginPath(); g.ellipse(0, 4, 1.6, 2.2, 0, 0, TAU); g.fill();
  }) },
  // Fouisseur : caillou arraché au sol, qui roule
  pebble: { K: { r: 5, hr: 4.6, spin: 5, col: '#ff9a5a' }, draw: S('pebble', 30, 30, (g, c) => {
    halo(g, c, 13, 13, 0.55);
    g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = 5.6 + ((i * 5) % 3) * 0.8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    g.strokeStyle = DARK; g.lineWidth = 2.6; g.stroke(); g.fillStyle = '#e8ddd2'; g.fill(); g.strokeStyle = c; g.lineWidth = 1.3; g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-1.8, -1.8, 1.8, 0, TAU); g.fill();
  }) },
  // Mortier : braises de l'obus qui éclate
  ember: { K: { r: 4.6, hr: 4.2, col: '#ff7a2c' }, draw: S('ember', 28, 28, (g, c) => {
    halo(g, '#ffd27a', 12, 12, 0.8);
    g.strokeStyle = DARK; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke();
    const gr = g.createRadialGradient(-0.8, -0.8, 0, 0, 0, 5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#fff0b0'); gr.addColorStop(1, c);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 4.8, 0, TAU); g.fill();
  }) },
};
