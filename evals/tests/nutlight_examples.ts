// Optional extension of test_nutlight_ink.ts. These imports resolve
// through the installed project's Vite server, inside the browser.
export async function checkExamples() {
  const N = await import('/src/nutlight/index.ts');
  const { BUDGET } = await import('/src/nutlight/art.ts');
  const { makeRT, SCALE } = await import('/src/engine/gl.ts');
  const { Vector3, WebGLRenderer, WebGLRenderTarget } = await import('/@id/three');
  const Beacons = (await import('/videos/nutlight-beacons/scenes/beacons.ts')).default;
  const Mail = (await import('/videos/nutlight-post/scenes/mail.ts')).default;
  const Tram = (await import('/videos/nutlight-tram/scenes/tram.ts')).default;
  const Chimes = (await import('/videos/nutlight-chimes/scenes/chimes.ts')).default;
  const Mills = (await import('/videos/nutlight-wind/scenes/mills.ts')).default;
  const { hub, spin, bridge, start } = await import('/videos/nutlight-wind/scenes/wheel.ts');
  const Breeze = (await import('/videos/nutlight-wind/scenes/breeze.ts')).default;
  const Gestures = (await import('/videos/nutlight-gestures/scenes/gestures.ts')).default;
  const Plans = (await import('/videos/nutlight-relay/scenes/plans.ts')).default;
  const Station = (await import('/videos/nutlight-relay/scenes/station.ts')).default;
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
  // perform() remembers what an act did a moment ago. The tram's second actor looked through the camera that
  // the first one's act moves, so it drew one frame when played and another after a seek. The kit says so on
  // the console: play each act from start to end, as the preview does, and listen.
  function play(label: string, act: (t: number) => unknown, seconds: number) {
    const { warn } = console;
    let said = '';
    console.warn = (...a) => {
      if (String(a[0]).startsWith('[act]')) said ||= a[0];
      else warn(...a);
    };
    try {
      for (let i = 0; i <= 60 * seconds; i++) act(i / 60);
    } finally {
      console.warn = warn;
    }
    if (said) throw Error(label + ': ' + said);
    counts['played ' + label] = 60 * seconds + 1;
  }
  try {
    if (SCALE !== 2) throw Error('Test the cutouts at the full render scale');
    for (const [label, Performed, seconds] of [['gestures', Gestures, 6], ['plans', Plans, 7], ['station', Station, 9], ['breeze', Breeze, 5]] as const) {
      const scene: any = new Performed(ctx);
      play(label, scene.acts ?? scene.act, seconds);
      scene.dispose();
    }
    const rate = 240;
    // In the history shot a walking heel must hit the projection
    // of its world mark, even as the camera changes height.
    const shot = new Beacons(ctx);
    const planted = [null, null] as (InstanceType<typeof Vector3> | null)[];
    for (let i = 0; i <= 10 * rate; i++) {
      const t = i / rate;
      const { card, hit, o } = shot.action(t);
      const joints = shot.amber.joints(0, 0, hit, o);
      for (const [index, point] of [joints.heelN, joints.heelF].entries()) {
        const sole = card.soles[index];
        const mark = sole.at.clone().project(shot.st.eye);
        const heel = card.point(point).project(shot.st.eye);
        measure('heel', Math.hypot((heel.x - mark.x) * 960, (heel.y - mark.y) * 540), t, 1e-6);
        if (sole.lift > 1e-8) planted[index] = null;
        else {
          const stop = (planted[index] ??= sole.at.clone());
          measure('plant', stop.distanceTo(sole.at), t, 1e-6);
        }
      }
    }
    if (!(counts.plant > rate && counts.plant < counts.heel)) throw Error('Missing walk or plant');

    // Draw only the two grip marks through the real cutouts. Measure
    // their centres from the output pixels before and after the pass.
    const marks = new WebGLRenderTarget(ctx.W, ctx.H);
    const data = new Uint8Array(36 * 36 * 4);
    const { watch, messenger } = shot;
    for (const mesh of shot.st.world.children) mesh.visible = mesh === messenger.mesh || mesh === watch.mesh;
    let behind = false,
      ahead = false;
    for (const t of [2.62, 3.14, 3.77, 5.1, 5.97, 7.31, 9.98]) {
      shot.st.begin(marks);
      shot.st.clear('#000000');
      const { hit, o, q } = shot.action(t);
      const points = [
        [messenger, shot.amber.joints(0, 0, hit, o).grip, '#ff0000'],
        [watch, shot.keeper.joints(0, 0, q, { view: 'front', face: -1 }).grip, '#00ff00'],
      ] as const;
      for (const [actor, pt, ink] of points)
        actor.paint(shot.st, (x: number, y: number) => shot.st.disc(x + pt[0], y + pt[1], 12, ink));
      shot.st.show();
      shot.st.end();
      const depth = [];
      for (const [channel, [actor, pt]] of points.entries()) {
        const pos = actor.point(pt);
        depth.push(-pos.clone().applyMatrix4(shot.st.eye.matrixWorldInverse).z);
        pos.project(shot.st.eye);
        const x = (pos.x + 1) * 960, y = (pos.y + 1) * 540;
        const u = Math.floor(x) - 18, v = Math.floor(y) - 18;
        if (u < 0 || v < 0 || u + 36 > ctx.W || v + 36 > ctx.H) throw Error('Palm left the shot at ' + t);
        renderer.readRenderTargetPixels(marks, u, v, 36, 36, data);
        let total = 0, dx = 0, dy = 0;
        for (let i = 0; i < 36 * 36; i++) {
          const k = data[4 * i + channel]!;
          total += k;
          dx += (u + (i % 36) + 0.5 - x) * k;
          dy += (v + Math.floor(i / 36) + 0.5 - y) * k;
        }
        measure('projection', Math.hypot(dx, dy) / total, t, 0.25);
      }
      if (depth[0] > depth[1] + 0.25) behind = true;
      if (behind && depth[0] < depth[1] - 0.25) ahead = true;
    }
    if (!ahead) throw Error('Messenger never drew ahead of keeper');
    play('beacons', shot.acts, 10);
    marks.dispose();
    shot.dispose();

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
      play(label, scene.acts, 12);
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
    play('tram', tram.acts, 8);
    tram.dispose();
    // Check both directions in profile. Here the heel is inside
    // the leg. The sole follows the mark, with the contact shadow
    // and the flat part of the foot a little farther forward.
    for (const down of [false, true]) {
      // (a render's context while it rehearses, or that would wait for a picture)
      const own = { ...ctx, export: true, params: { down, rehearse: true } };
      const scene = new Chimes(own);
      scene.init();
      own.export = false;
      const { st, card, actor, keys, lights } = scene;
      const label = down ? 'down' : 'up';
      planted.fill(null);
      for (let i = 0; i <= 8 * rate; i++) {
        const t = i / rate;
        st.begin(out);
        const { x, y, p } = scene.motion(t);
        lights.length = 0;
        for (const cue of scene.play) cue(t, x, y);
        card.draw(st, actor, p, { sources: lights });
        checkInk(label, card, i);
        const joints = actor.joints(0, 0, p);
        for (const [j, point] of [joints.soleN, joints.soleF].entries()) {
          const sole = card.soles[j];
          measure(label + ' sole', card.point(point).distanceTo(sole.at), t, 1e-6);
          if (sole.lift > 1e-7) {
            planted[j] = null;
            continue;
          }
          const stop = (planted[j] ??= sole.at.clone());
          measure(label + ' drift', stop.distanceTo(sole.at), t, 1e-6);
          const [u, v] = card.local(sole.at);
          const contact = u + sole.inset;
          let supported = false;
          for (const key of keys) {
            const left = card.local(key.solid.at(0, 1, 0.5));
            const right = card.local(key.solid.at(1, 1, 0.5));
            if (Math.abs(left[1] - v) < 1e-6 && left[0] < contact && contact < right[0]) supported = true;
          }
          if (!supported) throw Error(label + ' planted between keys at ' + t);
          measure(label + ' ink', gap(card, [contact, v]), t, 1);
        }
        for (const key of keys) clear(card, key.solid, label + ' key', t);
        st.end();
      }
      if (!(counts[label + ' ink'] > 8 * rate && counts[label + ' ink'] < counts[label + ' sole']))
        throw Error('Missing stair contact or lift on the way ' + label);
      play(label, scene.act, 8);
      scene.dispose();
    }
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
