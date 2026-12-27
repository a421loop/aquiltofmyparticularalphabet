/* recording the screen, only in the version of the tool made for it (data-screen on the first line of index.html).
   two ways: the screen with the camera, and only the screen. the camera is a video of its own, so it stays a little patch that can be moved afterwards.
   both are recorded by the browser itself, so it goes on while another window or tab is in front */
const SCREEN = (() => {
  const mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const M = navigator.mediaDevices, can = 'screen' in document.documentElement.dataset && !!(M && M.getDisplayMedia && window.MediaRecorder), type = l => l.find(t => MediaRecorder.isTypeSupported(t));
  const SHOW = ['video/mp4;codecs=vp9,opus', 'video/webm;codecs=vp9,opus', 'video/mp4;codecs=avc3.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], FACE = ['video/mp4;codecs=vp9', 'video/webm;codecs=vp9', 'video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1.640028', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  let rec = null;

  // a little patch with the camera in it
  function patch(v, color, seed){ const e = mk('div', 'camp'), c = mk('canvas', 'cl'); e.append(c, v); let was = ''; const lay = () => { const w = e.offsetWidth, h = e.offsetHeight, n = color(), k = [w, h, n].join(); if (w < 20 || k === was) return; was = k; PAINT.scrap(c, w, h, n, seed, false, .12); }; new ResizeObserver(lay).observe(e); e._paint = lay; return e; }

  // small files: few pictures a second and few bits, sharp words before smooth movement.
  // most: how many bytes fit. done gets { blob, d, r, cam, x, y }
  async function start(face, most, page, done, say){ if (rec || SOUND.busy()) return; rec = { off: false }; const me = rec, all = [], quit = s => { all.forEach(s => s.getTracks().forEach(t => t.stop())); rec = null; say(s || '', s ? 7000 : 0); };
    say('choose what to record', 60000); let shown, cam = null, mic = null;
    try { shown = await M.getDisplayMedia({ video: { frameRate: { ideal: 8, max: 10 }, width: { max: 1600 }, height: { max: 1000 } }, audio: true, selfBrowserSurface: 'include', surfaceSwitching: 'include' }); all.push(shown); } catch (e) { quit(e && e.name === 'NotAllowedError' ? '' : 'this browser could not record the screen'); return; }
    let note = ''; if (face) { say('asking for the camera', 60000);
      try { cam = await M.getUserMedia({ video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 10, max: 15 }, facingMode: 'user' } }); all.push(cam); } catch (e) { note = 'no camera here, so only the screen is recorded'; }
      try { mic = await M.getUserMedia({ audio: true }); all.push(mic); } catch (e) { note = cam ? 'no microphone here, so your voice is not recorded' : 'no camera or microphone here, so only the screen is recorded'; } }
    const track = shown.getVideoTracks()[0]; track.contentHint = 'detail'; if (track.readyState === 'ended') { quit(); return; }
    // the sound of the screen, when it is shared, and the voice, together
    const heard = [shown, mic].filter(s => s && s.getAudioTracks().length); let ac = null, out = [track]; if (heard.length) { ac = new (window.AudioContext || window.webkitAudioContext)(); const to = ac.createMediaStreamDestination(); heard.forEach(s => ac.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(to)); ac.resume().catch(() => {}); out.push(to.stream.getAudioTracks()[0]); }
    const make = (tracks, l, bits) => { const t = type(l), m = new MediaRecorder(new MediaStream(tracks), { ...(t && { mimeType: t }), videoBitsPerSecond: bits, audioBitsPerSecond: 32000, videoKeyFrameIntervalDuration: 20000 }), parts = []; let size = 0; m.ondataavailable = v => { if (v.data.size) { parts.push(v.data); size += v.data.size; } if (size > most * .92) end(true, 'that is as long as it can be, so it was kept'); }; m.onerror = () => end(true, 'the recording stopped, and what there was is kept');
      return { m, stop: () => new Promise(y => { const go = () => y(size ? new Blob(parts, { type: (m.mimeType || t || 'video/webm').split(';')[0] }) : null); if (m.state === 'inactive') go(); else { m.onstop = go; m.stop(); } }) }; };
    let A, B = null; try { A = make(out, SHOW, 200000); if (cam) B = make(cam.getVideoTracks(), FACE, 80000); } catch (e) { quit('this browser cannot record the screen'); return; }

    // the strip under the words, the same as when a sound is recorded
    const e = mk('div', 'rec keep scr'), cl = mk('canvas', 'cl'), dot = mk('canvas', 'dot'), tm = mk('span', 'tm', '0:00'), del = mk('button', '', 'delete'), ok = mk('button', 'go', 'save'); del.type = ok.type = 'button'; e.append(cl, dot, tm, mk('span', 'gap'), del, ok); e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'recording the screen'); document.querySelector('.foot').before(e); SOUND.mark(dot, 'dot', '#ee3e05');
    const lay = () => { e.style.color = PAINT.scrap(cl, e.offsetWidth, e.offsetHeight, PAINT.combo(page()).bg === PAINT.combo('cloth').bg ? 'vårutstillingen' : 'cloth', 'rec').text; }, ro = new ResizeObserver(lay); ro.observe(e); lay();
    // yourself, while it records. where it is dragged to is where it is on the video
    let live = null, x = .03, y = .68; if (cam) { const v = mk('video'); v.muted = v.playsInline = v.autoplay = true; v.srcObject = cam; live = patch(v, () => 'hell flower', 'camera'); live.classList.add('live'); document.body.append(live); const put = () => { live.style.left = x * innerWidth + 'px'; live.style.top = y * innerHeight + 'px'; }; put(); drag(live, (dx, dy, s) => { x = Math.max(0, Math.min(1 - live.offsetWidth / innerWidth, s.x + dx / innerWidth)); y = Math.max(0, Math.min(1 - live.offsetHeight / innerHeight, s.y + dy / innerHeight)); put(); }, () => ({ x, y })); }
    const t0 = performance.now(), sec = () => (performance.now() - t0) / 1000, tick = setInterval(() => { tm.textContent = SOUND.clock(Math.floor(sec())); }, 250), stay = v => v.preventDefault(); addEventListener('beforeunload', stay);
    async function end(keep, why){ if (me.off) return; me.off = true; const d = sec(); clearInterval(tick); ro.disconnect(); removeEventListener('beforeunload', stay); const { width, height } = track.getSettings(); e.remove(); if (live) live.remove(); const [a, b] = await Promise.all([A.stop(), B && B.stop()]); all.forEach(s => s.getTracks().forEach(t => t.stop())); if (ac) ac.close().catch(() => {}); rec = null; if (!keep) { say(''); return; } if (!a) { say('nothing was recorded', 6000); return; } await done({ blob: a, cam: b, d, r: width && height ? width / height : 1.78, x, y }); if (why) say(why, 7000); }
    track.onended = () => end(true); del.onclick = () => end(false); ok.onclick = () => end(true); me.end = end; SOUND.stop(); A.m.start(1000); if (B) B.m.start(1000); say(note, note ? 7000 : 0); }

  // press and drag something. move gets how far, and what `from` gave at the start
  function drag(el, move, from, done, not){ let s = null; el.addEventListener('pointerdown', v => { v.stopPropagation(); if (v.button || (not && not(v))) return; v.preventDefault(); s = { v, o: from(), go: false }; el.setPointerCapture(v.pointerId); }); el.addEventListener('pointermove', v => { if (!s) return; const dx = v.clientX - s.v.clientX, dy = v.clientY - s.v.clientY; if (!s.go && Math.hypot(dx, dy) < 4) return; s.go = true; move(dx, dy, s.o); });
    const up = () => { const g = s && s.go; s = null; if (g) { el._dragged = performance.now(); if (done) done(); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }

  // what is kept of a camera: which video, where it is and how wide, as parts of the video under it
  const within = (n, a, b, or) => Number.isFinite(+n) ? Math.max(a, Math.min(b, +n)) : or, clean = c => c && /^[\w-]{8,80}$/.test(c.a) ? { a: c.a, x: Math.round(within(c.x, 0, .95, .03) * 1000) / 1000, y: Math.round(within(c.y, 0, .95, .68) * 1000) / 1000, w: Math.round(within(c.w, .1, .6, .24) * 1000) / 1000 } : null;
  // the camera on a recording that is shown again. it follows the recording: plays, stops and jumps with it
  function on(box, main, c, color, write, changed){ const v = mk('video'); v.muted = v.playsInline = true; v.preload = 'metadata'; v.disablePictureInPicture = true; const e = patch(v, color, c.a), put = () => { e.style.width = c.w * 100 + '%'; e.style.left = c.x * 100 + '%'; e.style.top = c.y * 100 + '%'; }; put(); box.append(e); Promise.resolve(WEB.clip(c.a)).then(u => { v.src = u + '#t=0.1'; }, () => e.remove());
    const follow = () => { if (v.readyState && Math.abs(v.currentTime - main.currentTime) > .25) try { v.currentTime = main.currentTime; } catch (x) {} if (main.paused) v.pause(); else if (v.paused && !v.ended) v.play().catch(() => {}); }; for (const k of ['play', 'pause', 'seeked', 'timeupdate']) main.addEventListener(k, follow); v.addEventListener('loadedmetadata', follow);
    const fit = () => { const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; c.w = Math.max(.1, Math.min(.6, c.w)); c.x = Math.max(0, Math.min(1 - c.w, c.x)); c.y = Math.max(0, Math.min(Math.max(0, 1 - e.offsetHeight / H), c.y)); put(); }; new ResizeObserver(fit).observe(box);
    if (!write) { e.onclick = () => main.click(); return e; }
    const corner = q => { const r = e.getBoundingClientRect(), n = q.pointerType === 'touch' ? 26 : 16; return r.right - q.clientX < n && r.bottom - q.clientY < n; }; let big = false;
    e.addEventListener('pointermove', q => { if (!q.buttons) e.style.cursor = corner(q) ? 'nwse-resize' : 'move'; });
    drag(e, (dx, dy, s) => { if (big) c.w = s.w + dx / box.clientWidth; else { c.x = s.x + dx / box.clientWidth; c.y = s.y + dy / box.clientHeight; } fit(); }, () => ({ ...c }), changed, q => { big = corner(q); return false; }); e.addEventListener('click', q => { q.stopPropagation(); if (!e._dragged || performance.now() - e._dragged > 300) main.click(); }); e.addEventListener('dblclick', q => q.stopPropagation()); return e; }

  return { can, start, on, clean, busy: () => !!rec, finish: () => { if (rec && rec.end) rec.end(true); } };
})();
