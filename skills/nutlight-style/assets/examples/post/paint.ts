import * as N from '../../../src/nutlight';
// Reassign paint roles in one place. The same light grades the
// character, wet floor, enamel, glass and kelp beyond the window.
export const R = N.relight('dusk', {
  key: '#ffeba4',
  rim: '#59fafb',
  fill: '#166dc2',
  shadow: '#160d31',
  angle: -42,
  rimK: 1.89,
  night: 0.66,
  palette: {
    paper: '#fff2cd',
    rackGroove: '#120f2b',
    structDeep: '#101234',
    beam: '#152a58',
    beamLit: '#346da5',
    metal: '#b06642',
    metalLit: '#ffc464',
    wallLit: '#1274a1',
    wall: '#10305a',
    wallShade: '#060e2b',
    woodDark: '#531f35',
    moon: '#dbfff6',
    lampLight: '#fff194',
    slot: '#29edf9',
    holo: '#38edfd',
    windowWarm: '#ffcf5f',
    leafMid: '#137a87',
    leafNear: '#0d2b4e',
    leafTeal: '#149ca0',
    plantLit: '#8ee6bd',
  },
});
export const k = R.c;
export const brass = k.metalLit,
  gold = k.windowWarm,
  dark = k.wallShade,
  ink = k.rackGroove,
  mint = k.moon;
export const red = '#c33849',
  plum = '#641942',
  water = '#1ab9c5',
  coral = '#f96d64',
  ruby = '#9b1e43';

export const capsule = { lit: '#ffc332', shell: '#ff8319', shade: '#dc3624' };
export const tile = { base: '#102656', pool: '#006bcf', shine: '#13befc' };
export const jelly = {
  peach: '#ff8879',
  pink: '#fa5790',
  wine: '#941877',
  violet: '#42248e',
  lilac: '#c89efc',
  rim: '#ffd3ad',
};
export const sea = {
  foam: '#c2fff5',
  surface: '#0cddd7',
  mid: '#036eab',
  deep: '#072972',
  ray: '#b9fff0',
  ridges: ['#0092c0', '#0659a1', '#0f3376'],
  weed: '#0e4869',
  frond: '#11657d',
  lit: '#54cbc2',
  rock: '#235283',
  fan: '#cf4460',
  anemone: '#ff8839',
};

// One motif, from the capsule to the window crest.
export function stamp(c: N.C2, x: number, y: number, w: number, letter = k.paper, line = k.woodDark) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  c.fillStyle = line;
  c.fill(N.rr(-51, -29, 102, 65, 9));
  c.fillStyle = letter;
  c.fill(N.rr(-49, -30, 98, 60, 6));
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = N.css(line, 0.48);
  c.stroke(new Path2D('M-48 29L-17 0 M48 29L17 0'));
  c.fillStyle = letter;
  c.strokeStyle = line;
  const flap = new Path2D('M-48 -26L-5 6Q0 10 5 6L48 -26');
  c.fill(flap);
  c.stroke(flap);
  c.restore();
}

export function medallion(c: N.C2, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r / 60, r / 60);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    const wing = new Path2D('M41 -21C65 -17 101 -15 132 -34Q129 -7 103 -1L60 13Q53 22 44 30Z');
    for (let i = 0; i < 3; i++) {
      N.relief(c, R, wing, [40, -34, 92, 64], i ? brass : k.paper, { edge: 4, gloss: 0.5 });
      c.translate(-6, 21);
      c.scale(0.91, 0.78);
    }
    c.restore();
  }
  N.relief(c, R, N.ell(0, 0, 60, 60), [-60, -60, 120, 120], brass, { edge: 4, gloss: 0.91 });
  N.relief(c, R, N.ell(0, 0, 52, 52), [-52, -52, 104, 104], dark, { edge: 6, inset: true, gloss: 0.23 });
  c.strokeStyle = brass;
  c.lineWidth = 2;
  c.stroke(N.ell(0, 0, 44, 44));
  stamp(c, 0, 0, 62);
  c.restore();
}
