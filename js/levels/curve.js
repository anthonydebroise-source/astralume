// Courbe de progression : puissance d'un pilote qui joue régulièrement et améliore son vaisseau.
// Elle fixe à la fois la résistance des aliens et la puissance conseillée, pour qu'elles restent cohérentes.
export const expectedPower = (prog) => 100 * (1 + 0.204 * Math.pow(Math.max(0, prog), 0.853));
// Résistance des aliens : suit la puissance attendue (un pilote « dans les temps » met environ 2 s à abattre un alien)
export const hpCurve = (prog) => Math.max(1, expectedPower(prog) / 105);
// Modes à vaisseau imposé (défi du jour, boss de la semaine) : la puissance du joueur n'y compte pas
export const fairHp = (prog) => 1 + 0.038 * prog;
