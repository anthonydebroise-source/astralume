// Prépare le dossier « www/ » que Capacitor emballe dans l'app iPhone.
// On n'y copie QUE le jeu : pas les pages de développement (dev-*.html), ni les outils,
// ni le serveur multijoueur, ni le service worker (inutile dans l'app).
// Usage : node tools/capacitor-www.mjs   puis   npx cap sync ios
import { cpSync, rmSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'www');
const KEEP = ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'decors', 'assets'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of KEEP) {
  const src = join(root, f);
  if (!existsSync(src)) continue;
  cpSync(src, join(out, f), { recursive: true, filter: (p) => !/\.DS_Store$/.test(p) });
}
let n = 0, size = 0;
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; size += s.size; } } };
walk(out);
console.log(`www/ prêt : ${n} fichiers, ${(size / 1048576).toFixed(1)} Mo (sans service worker ni fichiers de développement)`);
