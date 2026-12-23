// Peintures (skins) des vaisseaux. Chaque peinture est une vraie FINITION, pas un simple voile de couleur :
//  • ramp  : dégradé de la carrosserie, de l'ombre profonde au reflet (5 couleurs) — appliqué sur l'éclairage du dessin,
//            les ombres et les reflets d'origine sont gardés et même renforcés ;
//  • finish : 'laque' (vernis brillant), 'cameleon' (la couleur change du nez à la queue et ondule en vol),
//             'galaxie' (nébuleuse et étoiles qui scintillent), 'or' / 'chrome' (métal poli, éclats de lumière),
//             'magma' (coque de lave figée, veines incandescentes qui battent), 'glace' (cristal à facettes, givre),
//             'carbone' (fibre tressée), 'sucre' (sucre d'orge à chevrons) ;
//  • bandes : bandes de course (ramp2), ramp2 : seconde couleur (caméléon, bandes, chevrons) ;
//  • accent : néons et lumières, tail : flammes des réacteurs ;
//  • skill  : compétence EXCLUSIVE d'événement (voir js/game/eventskills.js).
// Les index ne changent jamais (sauvegardes) : 1 = Puissance +15 %, 2 = Surchauffe, 3 = Aura de foudre (prestige).
const R = {
  or: ['#1e0f00', '#6e4206', '#d9a21b', '#ffe27a', '#fffbe8'],
  orPale: ['#2a1a04', '#86601a', '#e8c25a', '#fff0b0', '#ffffff'],
  blanc: ['#3e4656', '#9aa4b8', '#e4e9f4', '#ffffff', '#ffffff'],
  noir: ['#000000', '#08080c', '#18181f', '#34343f', '#8c8c9c'],
  carbone: ['#040405', '#121317', '#25272d', '#454850', '#b4b8c2'],
  charbon: ['#030202', '#140c0a', '#2a1a16', '#4e3630', '#a8867a'],
  chrome: ['#04060b', '#5d6884', '#eef3ff', '#2c3446', '#ffffff'],
  chromeNoir: ['#000000', '#1c2230', '#9aa6c0', '#10141c', '#f4f8ff'],
  glace: ['#021228', '#195794', '#6cc8ff', '#d4f3ff', '#ffffff'],
};
const sk = (name, finish, ramp, accent, o = {}) => ({ name, finish, ramp, accent, paint: o.paint || ramp[2], tail: o.tail || accent, ...o });
const SK = {
  etincelle: [
    { name: 'Origine' },
    sk('Rouge course', 'laque', ['#170003', '#5a000f', '#cc0f2c', '#ff5a5f', '#fff0ee'], '#ffcf3a', { bandes: R.blanc }),
    sk('Aurore', 'cameleon', ['#001826', '#005478', '#12c6e6', '#8ff6ff', '#f0ffff'], '#ff6ad5', { ramp2: ['#12002a', '#421088', '#9b4dff', '#e0a8ff', '#fbf0ff'] }),
    sk('Galaxie', 'galaxie', ['#010006', '#05041a', '#151046', '#3a2c90', '#b0a0ff'], '#c9a6ff', { tail: '#9f7bff', clouds: ['#ff4fd8', '#38f2ff'], metal: 0.8 }),
    sk('Pionnier', 'carbone', R.carbone, '#ffd23f', { bandes: R.or, exclusive: 'pack_depart', paint: '#3a3d45' }),
    sk('Sucre d’orge', 'sucre', R.blanc, '#7dffb0', { ramp2: ['#2e0006', '#7a0014', '#d8102c', '#ff4a5c', '#ffd6da'], tail: '#ff4a5c', paint: '#f2f6ff', exclusive: 'noel2026', event: 'noel2026', skill: 'givre', perk: '❄️ Compétence exclusive : Tempête de givre' }),
  ],
  paon: [
    { name: 'Origine' },
    sk('Saphir royal', 'laque', ['#000a24', '#06246e', '#1a5cff', '#7fb0ff', '#eef4ff'], '#ffd23f', { bandes: R.or }),
    sk('Crépuscule', 'cameleon', ['#2a0600', '#8a2a00', '#ff7a1a', '#ffc46a', '#fff4dc'], '#ffe14a', { ramp2: ['#2a0018', '#7a0a4a', '#ff2f8a', '#ff9ccc', '#fff0f6'] }),
    sk('Or impérial', 'or', R.or, '#ffe9a0', { metal: 0.85, tail: '#ffcf3a' }),
  ],
  lance: [
    { name: 'Origine' },
    sk('Émeraude', 'laque', ['#001a0c', '#00562a', '#10b85a', '#7dffb0', '#f0fff6'], '#ffd23f', { bandes: R.orPale }),
    sk('Mirage', 'cameleon', ['#1f1000', '#6e4200', '#e0a020', '#ffe08a', '#fffbe8'], '#ffffff', { ramp2: ['#001c1c', '#00605c', '#10c8b8', '#8af6ea', '#f0fffd'], tail: '#8af6ea' }),
    sk('Chrome liquide', 'chrome', R.chromeNoir, '#38f2ff', { paint: '#5a6274', metal: 0.9 }),
  ],
  essaim: [
    { name: 'Origine' },
    sk('Frelon', 'laque', ['#1f1400', '#6e4a00', '#ffc20a', '#ffe46a', '#fffbe0'], '#ff4a2a', { bandes: R.noir, tail: '#ffc20a' }),
    sk('Toxique', 'cameleon', ['#0a1a00', '#2e6a00', '#7dff1a', '#ccff8a', '#f8fff0'], '#d6ff3a', { ramp2: ['#001a1f', '#006070', '#10d8f0', '#8af2ff', '#f0feff'] }),
    sk('Magma', 'magma', R.charbon, '#ff7a1a', { tail: '#ffb21a', lava: ['#ff3a00', '#ffb21a', '#fff2a0'], paint: '#5a2a1a' }),
  ],
  tonnerre: [
    { name: 'Origine' },
    sk('Cobalt', 'laque', ['#000820', '#062a7a', '#1f6bff', '#8ab8ff', '#f0f6ff'], '#ffe94a', { bandes: R.blanc }),
    sk('Plasma', 'cameleon', ['#2a0024', '#7a0a6a', '#ff2fd0', '#ff9cf0', '#fff0fc'], '#7dfcff', { ramp2: ['#001a2a', '#005a80', '#18c8ff', '#9ae8ff', '#f0fbff'] }),
    sk('Tempête', 'galaxie', ['#000208', '#020a24', '#0a2460', '#2a5cc0', '#bcd8ff'], '#ffe94a', { clouds: ['#7dfcff', '#ffe94a'] }),
  ],
  diapason: [
    { name: 'Origine' },
    sk('Corail', 'laque', ['#2a0500', '#8a1f10', '#ff5a3c', '#ffaa8a', '#fff1ea'], '#fff1b0', { bandes: R.blanc }),
    sk('Abysse', 'cameleon', ['#001a1a', '#006060', '#10d0b8', '#8af6e6', '#f0fffc'], '#7dffea', { ramp2: ['#05002a', '#1a0a7a', '#4a3cff', '#a8a0ff', '#f2f0ff'] }),
    sk('Cristal', 'glace', R.glace, '#c8f6ff', { tail: '#7dd8ff' }),
  ],
  singularite: [
    { name: 'Origine' },
    sk('Horizon d’or', 'laque', R.noir, '#ffcf4a', { bandes: R.or, paint: '#2a2a33' }),
    sk('Supernova', 'cameleon', ['#2a0008', '#8a0020', '#ff1a40', '#ff8a9a', '#fff0f2'], '#ffe14a', { ramp2: ['#2a1000', '#8a4000', '#ff9a1a', '#ffd08a', '#fff8ec'] }),
    sk('Nébuleuse', 'galaxie', ['#030008', '#10041f', '#300c58', '#7a30b8', '#e8c8ff'], '#ff7ad9', { clouds: ['#ff4fa0', '#5ad8ff'] }),
  ],
  faucheuse: [
    { name: 'Origine' },
    sk('Lune d’argent', 'laque', ['#0a0e16', '#3a4558', '#9aa8c0', '#dde6f5', '#ffffff'], '#5ab8ff'),
    sk('Venin', 'cameleon', ['#0a1a00', '#2a6a00', '#6aff2a', '#c4ff9a', '#f6fff0'], '#c6ff3a', { ramp2: ['#14002a', '#4a0a8a', '#a24dff', '#d8b0ff', '#faf2ff'], tail: '#a24dff' }),
    sk('Éclipse', 'chrome', ['#000000', '#16110a', '#6a5528', '#0c0905', '#ffe9a8'], '#ffb21a', { paint: '#3a2a10', metal: 0.6 }),
  ],
  kaleido: [
    { name: 'Origine' },
    sk('Rubis', 'laque', ['#1a0006', '#6a0018', '#e0103a', '#ff7a90', '#fff0f3'], '#ffd23f'),
    sk('Aurore boréale', 'cameleon', ['#001a10', '#006a48', '#10e8a0', '#9affda', '#f0fff9'], '#7dfcff', { ramp2: ['#0a0030', '#30108a', '#7a4dff', '#c8b0ff', '#f6f2ff'] }),
    sk('Diamant noir', 'glace', ['#000000', '#08080f', '#22223a', '#62628c', '#f0f0ff'], '#9ff6ff', { tail: '#9ff6ff', prism: true, paint: '#2a2a40' }),
  ],
  phenix: [
    { name: 'Origine' },
    sk('Flamme bleue', 'laque', ['#000a2a', '#0a2a8a', '#2b7bff', '#9ad0ff', '#f0f8ff'], '#9ff6ff'),
    sk('Feu sacré', 'cameleon', ['#2a0020', '#8a0a5a', '#ff2fa0', '#ff9cd0', '#fff0f8'], '#fff1a0', { ramp2: ['#2a1400', '#8a5000', '#ffb01a', '#ffe08a', '#fffbea'], tail: '#ffb01a' }),
    sk('Soleil noir', 'magma', R.charbon, '#ff4a2a', { lava: ['#d01000', '#ff6a1a', '#ffd08a'], paint: '#4a1a10' }),
  ],
};
// nom lisible de la finition (Hangar)
export const FINISH_NAME = { laque: 'Laque', cameleon: 'Caméléon', galaxie: 'Galaxie', or: 'Or poli', chrome: 'Chrome', magma: 'Magma', glace: 'Cristal', carbone: 'Carbone', sucre: 'Sucre d’orge' };
export function shipSkins(id) { return SK[id] || [{ name: 'Origine' }]; }
export function shipSkin(id, i) { const l = SK[id]; return l && i > 0 ? l[i] : null; }
