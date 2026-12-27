import * as N from '../../../src/nutlight';

// Each scene has its own light. Name the extra materials here so the
// same drawing can move into a different setting with a palette change.
export const first = N.relight('blueHour', { post: { exposure: 1.039 } });
export const tint = { daylight: '#FFFFFF', dim: '#ACB5DC' };

export const space = {
  sky: { top: '#030729', bottom: '#212265' },
  band: '#51A8FF',
  river: { base: '#321FC0', lit: '#A63CD6', accent: '#FF9CC4' },
  lane: { base: '#0E7CC4', lit: '#46AEFF', accent: '#D6FAFF' },
  earth: { day: '#5FA0EF', night: '#171046', atmosphere: '#3186FF', warm: '#DCF5FF' },
  surface: { ocean: '#0A48C6', land: '#1F8A5E', land2: '#8CCB5C', field: '#E8AC4E' },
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
    solar: '#1F3FA6',
    metal: '#3C4270',
    baseMetal: '#D3D0E0',
    windowWarm: '#FFAA2D',
    lampLight: '#FFE182',
  },
});

export const outpost = {
  sky: { top: '#001435', bottom: '#114482' },
  earth: { day: '#D1E6FF', night: '#14244A', atmosphere: '#75BFFF' },
  surface: { ocean: '#0B43A2' },
  projection: { day: '#79E7FF', day2: '#023ADB', night: '#004BCC' },
  orbit: '#8CEFFF',
  beacon: '#FF2520',
  core: '#FF634D',
  range: { base: '#29365C', lit: '#A6A3BA' },
  scree: { base: '#514F70', lit: '#D0CADA', rock: '#151939' },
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
