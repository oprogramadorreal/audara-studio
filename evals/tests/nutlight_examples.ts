// Optional extension of test_nutlight_ink.ts. These imports resolve
// through the installed project's Vite server, inside the browser.
export async function checkExamples() {
  const N = await import('/src/nutlight/index.ts');
  const { BUDGET } = await import('/src/nutlight/art.ts');
  const { makeRT, SCALE } = await import('/src/engine/gl.ts');
  const { Vector3, WebGLRenderer } = await import('/@id/three');
  const Mail = (await import('/videos/nutlight-post/scenes/mail.ts')).default;
  const Tram = (await import('/videos/nutlight-tram/scenes/tram.ts')).default;
  const Mills = (await import('/videos/nutlight-wind/scenes/mills.ts')).default;
  const { hub, spin, bridge, start } = await import('/videos/nutlight-wind/scenes/wheel.ts');
  const renderer = new WebGLRenderer({ powerPreference: 'high-performance' });
  renderer.autoClear = false;
  const before = BUDGET.texels;
  const out = makeRT(8, 8);
  const ctx = { W: 1920, H: 1080, renderer, params: {}, id: 'examples' };
  const max: Record<string, number> = {};
  const counts: Record<string, number> = {};
  function measure(key: string, value: number, t: number, limit: number) {
    if (!(Math.abs(value) <= limit)) throw Error(`${key} at ${t}s measured ${value}, limit ${limit}`);
    max[key] = Math.max(Math.abs(value), max[key] ?? 0);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  // A box through the body catches a blank cutout or an empty readback.
  const control = new N.Solid([-61, -154], [38, -99]);
  function checkInk(label: string, card: any, i: number) {
    if (i % 31) return;
    if (!((control.ink(renderer, card)?.depth ?? 0) > 15)) throw Error(label + ' lost control at ' + i);
    counts[label + ' controls'] = (counts[label + ' controls'] ?? 0) + 1;
  }
  // Nearest painted pixel to the point on the surface in drawing units.
  function gap(card: any, [a, b]: number[]) {
    let d = Infinity;
    card.inspect(renderer, [a - 6, b - 6], [a + 6, b + 6], (x: number, y: number) => {
      d = Math.min(d, Math.hypot(x - a, y - b));
    });
    return d;
  }
  function clear(card: any, solid: any, label: string, t: number) {
    const hit = solid.ink(renderer, card);
    if (hit) throw Error(`${label} at ${t}s penetrates by ${hit.depth}`);
  }
  try {
    if (SCALE !== 2) throw Error('Test the cutouts at the full render scale');
    const rate = 240;
    let wide;
    for (const close of [false, true]) {
      const scene = new Mail({ ...ctx, params: { close } });
      const {
        st,
        card,
        actor,
        depot: { tray, platform, lid, walls },
      } = scene;
      const label = close ? 'close' : 'wide';
      const surfaces = [tray, platform, lid, ...walls, ...scene.furniture];
      for (let i = 0; i <= 12 * rate; i++) {
        const t = i / rate;
        st.begin(out);
        const { pose, opts, tap } = scene.action(t);
        card.draw(st, actor, pose, opts);
        checkInk(label, card, i);
        if (t === 8) {
          if (!close) wide = st.eye.position.clone();
          else if (!wide || wide.distanceTo(st.eye.position) < 1) throw Error('Both cameras at the same switch angle');
        }
        if (tap.press === 1) measure(label + ' press', gap(card, card.local(lid.solid.at(0.48, 1, 0.5))), t, 1);
        for (let j = 0; j < surfaces.length; j++) clear(card, surfaces[j].solid, label + ' support ' + j, t);
        st.end();
      }
      if (!counts[label + ' press']) throw Error('Missed the ' + label + ' press');
      scene.dispose();
    }
    // Keep the closed grip but remove the handle's ink. Any coverage
    // at the grip then comes from the driver.
    const tram = new Tram(ctx);
    tram.init();
    const { st, card, driver, friend, scout } = tram;
    const handle = N.bakeAt(54, 178, 27, 36, () => {});
    function rest(label: string, who: any, object: any, t: number) {
      clear(who, object.solid, label, t);
      let gap = Infinity;
      who.inspect(renderer, [-176, -6], [176, 4], (_x: number, y: number) => {
        gap = Math.min(gap, -y);
      });
      measure(label, gap, t, 1);
    }
    for (let i = 0; i <= 8 * rate; i++) {
      const t = i / rate;
      st.begin(out);
      const { pose, opts, prop } = tram.action(t);
      card.draw(st, driver, pose, { ...opts, hold: handle });
      checkInk('tram', card, i);
      measure('grip', gap(card, prop.pivot), t, 1);
      const axle = card.point(prop.point([0, 125]));
      measure('axle', tram.car.localToWorld(new Vector3(194, 17, 0)).distanceTo(axle), t, 1e-6);
      const joints = driver.joints(0, 0, pose, opts);
      measure('palm', card.point(joints.grip).distanceTo(card.point(prop.pivot)), t, 1e-6);
      rest('seat', card, tram.seat, t);
      if (t >= 5.3) {
        friend.draw(st, scout, tram.greeting(t), { view: 'front', face: -1 });
        rest('platform', friend, tram.platform, t);
      }
      st.end();
    }
    tram.dispose();
    // Follow each of the four blade tips at 1 ms through the 2D to
    // perspective match. The axle cap sits slightly forward of the blades.
    const field = new Mills(ctx);
    const { rotor, pin } = field.mills[0];
    for (let i = 0; i <= 1140; i++) {
      const t = start + i / 1000,
        u = i / 1140;
      field.action(t, u);
      const h = hub(t),
        focus = N.focusAt(N.matchCam(h, bridge(t, u)), h),
        a = spin(t);
      function check(label: string, obj: any, x: number, y: number, limit: number) {
        const v = obj.localToWorld(new Vector3(x, -y, 0)).project(field.st.eye);
        const dx = (v.x + 1) * 960 - focus.x - 2 * focus.r * (x * Math.cos(a) - y * Math.sin(a));
        const dy = (1 - v.y) * 540 - focus.y - 2 * focus.r * (x * Math.sin(a) + y * Math.cos(a));
        measure(label, Math.hypot(dx, dy), t, limit);
      }
      check('wheel', rotor, 0, 0, 1e-6);
      check('cap', pin, 0, 0, 0.25);
      let x = -115 / 800,
        y = -364 / 800;
      for (let j = 0; j < 4; j++) {
        check('blade', rotor, x, y, 1e-6);
        [x, y] = [-y, x];
      }
    }
    field.dispose();
    if (BUDGET.texels !== before) throw Error('Unreleased example drawings');
    return { counts, max };
  } finally {
    out.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
