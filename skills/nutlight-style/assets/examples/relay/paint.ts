import * as N from '../../../src/nutlight';

// Each scene has its own light. Name the extra materials here so the
// same drawing can move into a different setting with a palette change.
export const first = N.relight('blueHour', { post: { exposure: 1.039 } });
export const tint = { daylight: '#FFFFFF', dim: '#ACB5DC' };

export const space = {
  sky: { top: '#030729', bottom: '#212265' },
  band: '#51A8FF',
  river: { base: '#241C86', lit: '#6A3BB4', accent: '#F2A0B8' },
  lane: { base: '#15559A', lit: '#3C8BD6', accent: '#E4F0FF' },
  earth: { day: '#5FA0EF', night: '#171046', atmosphere: '#3186FF', warm: '#DCF5FF' },
  surface: {
    ocean: '#0A48B8',
    land: '#3E8A6C',
    land2: '#7DBB72',
    field: '#D9B878',
    cloud: '#FAFFFF',
    cloudShade: '#86BAFF',
  },
  moon: { day: '#F5E6D1', day2: '#A097AE', night: '#221F53', atmosphere: '#ADA9FF', warm: '#FFE5B1' },
};

export const R = N.relight('moonbase', {
  key: '#FFE098',
  rim: '#7CE7FF',
  fill: '#393C61',
  post: { exposure: 0.977, grain: 0.012, vignette: 0.245, bloom: 0.78, ca: 0.19 },
  palette: {
    metal: '#303565',
    metalLit: '#819BD3',
    device: '#161C43',
    structDeep: '#020629',
    stripAmber: '#FFAE58',
    slot: '#00D9FF',
    holo: '#41DBFF',
    screen: '#000F39',
    led: '#FF7B00',
    windowWarm: '#FFAA37',
  },
});
export const exterior = N.relight('moonbase', {
  palette: {
    skyTop: '#18234C',
    haze: '#B2ADBD',
    leafMid: '#616379',
    leafNear: '#242851',
    metalLit: '#D2D8E9',
    solar: '#122B6C',
    baseMetal: '#D7D5DF',
    windowWarm: '#FFAA2D',
    lampLight: '#FFE182',
  },
});

export const outpost = {
  sky: { top: '#001435', bottom: '#114482' },
  earth: { day: '#D1E6FF', night: '#14244A', atmosphere: '#75BFFF' },
  surface: {
    ocean: '#0C46A4',
    land: '#4A8468',
    land2: '#7FA66A',
    field: '#CDAE78',
    cloud: '#F4FAFF',
    cloudShade: '#8FB0F0',
  },
  projection: { day: '#79E7FF', day2: '#023ADB', night: '#004BCC' },
  orbit: '#8CEFFF',
  beacon: '#FF2520',
  core: '#FF634D',
  far: { base: '#2D3551', lit: '#AFB1C4' },
  near: { lit: '#CDD3DA', base: '#6B7283' },
  scree: { base: '#514F70', lit: '#D0CADA', rock: '#151939' },
  dome: '#FFB735',
  frame: '#404369',
  mullion: '#582532',
  copper: '#B57842',
  alloy: '#898CAA',
};

export const cabin = {
  helmet: '#B59F9D',
  edge: '#FFE3B8',
  visor: '#0A1944',
  glint: '#16437E',
  streak: '#97C7FF',
  port: '#FFAE38',
  lamp: '#FFAF26',
  recess: '#764030',
  glow: '#CF6322',
  falloff: '#6C453C',
  shade: '#323454',
  shelf: '#A58174',
  plant: '#182B10',
  leaf: '#868332',
  deck: '#0A0E31',
  lip: '#B17269',
  desk: '#DC996B',
  wash: '#FFD79C',
  pool: '#FFB642',
  foreground: { base: '#060927', accent: '#55466A', wash: '#101A45' },
  mug: N.relight('moonbase', { palette: { device: '#655666', chairLit: '#BC89A7', windowWarm: '#1C4166' } }),
  seat: N.relight('moonbase', { palette: { chair: '#303767', chairLit: '#867FD9', structDeep: '#181C3B' } }),
};

export const buggy = {
  rim: '#7D8FAD',
  body: '#C9CED5',
  lit: '#FFF9E3',
  shade: '#8191A9',
  hatch: '#4D5168',
  window: '#092244',
  flash: '#56AAC2',
  seam: '#4E5C7D',
  vent: '#57749B',
  guard: '#687790',
};
