/* MY UNIVERSE — interface layer: Captain Azi comms, voice/audio, planet panels, classic view. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = (id) => PROJECTS.find((p) => p.id === id);
  const planetById = (id) => PLANETS.find((p) => p.id === id);

  /* ================= AUDIO ================= */
  const Audio2 = {
    muted: false, ctx: null, master: null, voice: null,
    init() {
      if (this.ctx) return;
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const ctx = (this.ctx = new C());
        this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
        // Ambient score: a slow, warm chord progression (Dmaj9 → Bm9 → Gmaj9 → Aadd9) with long fades,
        // a soft sub, a generated reverb and an occasional quiet note. Nothing held on one pitch for long.
        const out = ctx.createGain(); out.gain.value = 0.9; out.connect(this.master);
        const warm = ctx.createBiquadFilter(); warm.type = "lowpass"; warm.frequency.value = 900; warm.Q.value = 0.2; warm.connect(out);
        const rev = ctx.createConvolver(), rlen = ctx.sampleRate * 4.5, ir = ctx.createBuffer(2, rlen, ctx.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < rlen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rlen, 2.6); }
        rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; rev.connect(wet); wet.connect(out);
        const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
        const chords = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 62], [45, 52, 57, 59, 61]];
        const scale = [62, 64, 66, 69, 71, 74, 76, 78];
        const CH = 13; let ci = 0;
        const pad = (notes, t) => {
          const dur = CH + 6;
          notes.forEach((m, k) => {
            const g = ctx.createGain(); const peak = (k === 0 ? 0.014 : 0.009);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 5); g.gain.setValueAtTime(peak, t + CH - 1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            g.connect(warm); g.connect(rev);
            [-6, 6].forEach((dt) => { const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = mtof(m); o.detune.value = dt; o.connect(g); o.start(t); o.stop(t + dur + 0.1); });
          });
          const sub = ctx.createOscillator(), sg = ctx.createGain(); sub.type = "sine"; sub.frequency.value = mtof(notes[0] - 12);
          sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.02, t + 6); sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          sub.connect(sg); sg.connect(out); sub.start(t); sub.stop(t + dur + 0.1);
        };
        const pluck = (m, t) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = "sine"; o.frequency.value = mtof(m);
          lp.type = "lowpass"; lp.frequency.value = 1800;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
          o.connect(lp); lp.connect(g); g.connect(out); g.connect(rev); o.start(t); o.stop(t + 3);
        };
        const tick = () => {
          if (document.visibilityState === "visible" && this.musicOn && !this.muted) {
            const t = ctx.currentTime + 0.1; pad(chords[ci % chords.length], t);
            // 0–2 quiet notes per chord, never while Captain Azi is talking
            if (!this.voice) { const n = Math.random() < 0.35 ? 0 : (Math.random() < 0.6 ? 1 : 2);
              for (let j = 0; j < n; j++) pluck(scale[Math.floor(Math.random() * scale.length)], t + 3 + Math.random() * (CH - 5)); }
            ci++; setTimeout(tick, CH * 1000);
          } else setTimeout(tick, 800); // music off/hidden: check again soon so it resumes quickly
        };
        tick();
        document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") ctx.suspend(); else ctx.resume(); });
        this.fade(this.level(), 4);
      } catch (e) { /* audio is optional */ }
    },
    musicOn: true,
    level() { return this.voice ? 0.12 : 0.5; },
    fade(v, t = 0.6) { if (!this.ctx) return; const g = this.master.gain; g.cancelScheduledValues(this.ctx.currentTime); g.setTargetAtTime(this.muted || !this.musicOn ? 0 : v, this.ctx.currentTime, t / 3); },
    toggleMusic() {
      this.musicOn = !this.musicOn; document.body.classList.toggle("music-off", !this.musicOn); this.fade(this.level());
      try { localStorage.setItem("mu-music", this.musicOn ? "1" : "0"); } catch (e) {}
    },
    blip(freq = 880, dur = 0.08, type = "sine", vol = 0.018) {
      if (!this.ctx || this.muted) return;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = freq;
            g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
      o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + dur + 0.02);
    },
    /* Captain Azi's radio chirp — his 'voice' when no recorded line exists. */
    chirp() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      [[660, 0], [880, 0.07]].forEach(([f, d]) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.03, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
        o.connect(g); g.connect(this.ctx.destination); o.start(t + d); o.stop(t + d + 0.14);
      });
    },
    whoosh(dur = 1.6) {
      if (!this.ctx || this.muted) return;
      const ctx = this.ctx, len = ctx.sampleRate * dur, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(200, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + dur * 0.5); f.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
    },
    /* Plays assets/audio/<id>.mp3 if it exists. Resolves when finished; resolves false if missing. */
    playVoice(id) {
      this.stopVoice();
      if (!id || this.muted || !(window.VOICES || []).includes(id)) return Promise.resolve(false);
      return new Promise((res) => {
        const a = new Audio("assets/audio/" + id + ".mp3"); this.voice = a; a.volume = 1;
        let done = false; const fin = (ok) => { if (!done) { done = true; res(ok); } };
        a.addEventListener("ended", () => fin(true)); a.addEventListener("error", () => fin(false));
        a.play().then(() => this.fade(0.12)).catch(() => fin(false));
      }).then((ok) => { if (this.voice && this.voice.ended) this.voice = null; this.fade(this.level()); return ok; });
    },
    stopVoice() { if (this.voice) { try { this.voice.pause(); } catch (e) {} this.voice = null; } },
    toggle() {
      this.muted = !this.muted; document.body.classList.toggle("muted", this.muted);
      if (this.muted) this.stopVoice(); this.fade(this.level());
      try { localStorage.setItem("mu-muted", this.muted ? "1" : "0"); } catch (e) {}
    }
  };
  try {
    if (localStorage.getItem("mu-muted") === "1") { Audio2.muted = true; document.body.classList.add("muted"); }
    if (localStorage.getItem("mu-music") === "0") { Audio2.musicOn = false; document.body.classList.add("music-off"); }
  } catch (e) {}

  /* ================= CAPTAIN AZI COMMS ================= */
  const EXPR = ["neutral", "smile", "excited", "surprised", "thinking", "confident"];
  EXPR.forEach((e) => { const i = new Image(); i.src = "assets/azi/" + e + ".png"; });
  let sayToken = 0;
  const Comms = {
    el: $("#comms"), text: $("#commsText"), img: $("#azi"), actionsEl: $("#commsActions"),
    show() { this.el.classList.add("show"); },
    hide() { this.el.classList.remove("show"); Audio2.stopVoice(); },
    expr(e) { if (EXPR.includes(e)) this.img.src = "assets/azi/" + e + ".png"; },
    /* line: {id, text, expr}. Types the text while the voice (if any) plays. */
    say(line, actions) {
      const my = ++sayToken; this.show(); this.el.classList.remove("min");
      this.expr(line.expr || "smile"); this.actions(actions || []);
      this.el.classList.add("speaking"); window.World && World.setPilotTalking(true);
      const txt = line.text; this.text.innerHTML = '<span class="caret"></span>'; $("#commsSr").textContent = "Captain Azi: " + txt;
      const voice = Audio2.playVoice(line.id);
      if (!Audio2.voice) Audio2.chirp();
      const typing = new Promise((res) => {
        let i = 0; const speed = 24;
        const step = () => {
          if (my !== sayToken) return res();
          i = Math.min(txt.length, i + 1);
          this.text.innerHTML = esc(txt.slice(0, i)) + (i < txt.length ? '<span class="caret"></span>' : "");
          if (i < txt.length) setTimeout(step, txt[i - 1] === "." || txt[i - 1] === "," ? speed * 6 : speed); else res();
        };
        step();
      });
      return Promise.all([typing, voice]).then(([, played]) => {
        if (my !== sayToken) return false;
        if (!played) return new Promise((r) => setTimeout(r, Math.min(2200, 400 + txt.length * 18))).then(() => my === sayToken);
        return true;
      }).then((ok) => { if (my === sayToken) { this.el.classList.remove("speaking"); window.World && World.setPilotTalking(false); } return ok; });
    },
    actions(list) {
      this.actionsEl.innerHTML = "";
      list.forEach((a) => {
        const b = document.createElement("button"); b.className = "chip" + (a.primary ? " primary" : ""); b.textContent = a.label;
        b.addEventListener("click", () => { Audio2.blip(990, 0.06); a.fn(); }); this.actionsEl.appendChild(b);
      });
    },
    cancel() { sayToken++; Audio2.stopVoice(); this.el.classList.remove("speaking"); window.World && World.setPilotTalking(false); }
  };
  $("#commsMin").addEventListener("click", () => Comms.el.classList.add("min"));
  $(".comms-portrait").addEventListener("click", () => { if (Comms.el.classList.contains("min")) Comms.el.classList.remove("min"); });

  function hubActions() {
    return [
      { label: "Ask me something", fn: () => askMenu() },
      { label: "Take the guided tour", fn: () => World.startTour() }
    ];
  }
  function askMenu() {
    Comms.say({ id: null, expr: "thinking", text: "Sure — what do you want to know?" },
      FAQ.map((f) => ({ label: f.q, fn: () => answer(f) })).concat([{ label: "Never mind", fn: () => Comms.say(LINES.back, hubActions()) }]));
  }
  function answer(f) {
    const acts = [];
    if (f.go) {
      const proj = byId(f.go);
      acts.push({ label: proj ? "Show me that project" : "Take me there", primary: true, fn: () => proj ? World.goPlanet("project9", { project: f.go }) : World.goPlanet(f.go) });
    } else acts.push({ label: "Open contact", primary: true, fn: () => openContact() });
    acts.push({ label: "Ask another question", fn: () => askMenu() });
    Comms.say({ id: f.id, expr: f.expr, text: f.a }, acts);
  }

  /* ================= DIAGRAMS ================= */
  const box = (x, y, w, h, t, s, c) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".7"/><text x="${x + w / 2}" y="${y + h / 2 - (s ? 4 : -4)}" text-anchor="middle" fill="#eef3ff" font-size="12.5" font-weight="600">${t}</text>${s ? `<text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" fill="#aab5d6" font-size="10.5">${s}</text>` : ""}</g>`;
  const arr = (x1, y1, x2, y2, l) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6f7aa3" stroke-width="1.6" marker-end="url(#ah)"/>${l ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" fill="#aab5d6" font-size="10">${l}</text>` : ""}`;
  const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6f7aa3"/></marker></defs>`;
  const DIAGRAMS = {
    energy: `<svg viewBox="0 0 660 270" font-family="Space Grotesk,sans-serif">${defs}
      ${box(10, 20, 150, 56, "PZEM-004T", "voltage · current · power", "#3ee29a")}
      ${box(10, 108, 150, 56, "ESP32", "edge firmware", "#22d3ee")}
      ${arr(85, 76, 85, 106)}
      ${box(205, 70, 110, 40, "Wi-Fi", "", "#9fb4ff")}${box(205, 128, 110, 40, "GPRS", "", "#9fb4ff")}
      ${arr(160, 128, 203, 92)}${arr(160, 144, 203, 148)}
      ${box(355, 92, 120, 56, "MQTT broker", "secured with TLS", "#ffb547")}
      ${arr(315, 90, 353, 112)}${arr(315, 148, 353, 130)}
      ${box(515, 20, 135, 56, "Raspberry Pi 4", "Node-RED", "#ff8a3d")}
      ${arr(475, 112, 540, 78)}
      ${box(515, 108, 135, 40, "Live dashboard", "", "#22d3ee")}
      ${box(515, 160, 135, 46, "Anomaly detection", "& automation", "#ff5fb0")}
      ${box(515, 218, 135, 40, "SQLite storage", "", "#3ee29a")}
      <line x1="500" y1="48" x2="500" y2="238" stroke="#6f7aa3" stroke-width="1.4" stroke-dasharray="3 3"/>
      ${arr(500, 128, 513, 128)}${arr(500, 183, 513, 183)}${arr(500, 238, 513, 238)}
      <line x1="500" y1="48" x2="514" y2="48" stroke="#6f7aa3" stroke-width="1.4" stroke-dasharray="3 3"/>
      <text x="10" y="200" fill="#6f7aa3" font-size="10.5">Field device → connectivity → secure messaging → edge gateway</text></svg>`,
    aisa: `<svg viewBox="0 0 660 150" font-family="Space Grotesk,sans-serif">${defs}
      ${box(10, 45, 120, 60, "Documents", "invoices · receipts", "#9fb4ff")}${arr(130, 75, 160, 75)}
      ${box(162, 45, 120, 60, "Tesseract OCR", "text extraction", "#22d3ee")}${arr(282, 75, 312, 75)}
      ${box(314, 45, 120, 60, "PyTorch model", "categorization", "#b07cff")}${arr(434, 75, 464, 75)}
      ${box(466, 45, 184, 60, "Reporting dashboard", "anomalies · task automation", "#ffb547")}</svg>`
  };

  /* ================= PANELS ================= */
  const panel = $("#panel"), inner = $("#panelInner");
  const badge = (p) => `<span class="badge ${p.status}">${esc(p.statusLabel)}</span>`;
  const head = (pl) => `<p class="p-kicker">PLANET ${pl.n}</p><h2 class="p-title">${pl.name}</h2><p class="p-sub">${esc(pl.sub)}</p>`;
  const projCard = (p) => `<button class="pcard ${p.flagship ? "flag" : ""}" data-proj="${p.id}">
      ${p.images[0] ? `<div class="thumb" style="background-image:url('assets/projects/${p.images[0][0]}')"></div>` : p.icon ? `<span class="picon" aria-hidden="true">${p.icon}</span>` : ""}
      <div style="display:flex;gap:6px;flex-wrap:wrap">${p.flagship ? '<span class="badge flagship">Flagship</span>' : ""}${badge(p)}</div>
      <h4>${esc(p.title)}</h4><p>${esc(p.tagline)}</p><span class="more">${p.links && /live|play|try/i.test(p.links[0][0]) ? "▶ Live demo inside · " : ""}Open mission file →</span></button>`;
  const projList = (ids) => `<div class="pgrid">${ids.map((id) => projCard(byId(id))).join("")}</div>`;

  function projectDetail(p, backTo) {
    return `<button class="back-link" data-back="${backTo}">← Back to ${planetById(backTo).name}</button>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${p.flagship ? '<span class="badge flagship">Flagship project</span>' : ""}${badge(p)}</div>
      <h2 class="p-title" style="font-size:clamp(1.5rem,4vw,2.2rem)">${esc(p.title)}</h2>
      <p class="p-sub">${esc(p.tagline)}</p>
      <dl class="meta">${p.org ? `<dt>Context</dt><dd>${esc(p.org)}</dd>` : ""}${p.period ? `<dt>Period</dt><dd>${esc(p.period)}</dd>` : ""}${p.role ? `<dt>Role</dt><dd>${esc(p.role)}</dd>` : ""}</dl>
      ${p.links ? `<div class="plinks">${p.links.map((l, i) => `<a class="btn ${i ? "btn-ghost" : "btn-primary"} btn-sm" href="${l[1]}" target="_blank" rel="noopener">${i ? "" : "▶ "}${esc(l[0])} ↗</a>`).join("")}</div>` : ""}
      <h3 class="p-h">PROBLEM</h3><p class="p-text">${esc(p.problem)}</p>
      <h3 class="p-h">OBJECTIVE</h3><p class="p-text">${esc(p.objective)}</p>
      <h3 class="p-h">MY CONTRIBUTION</h3><ul class="blist">${p.contribution.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      ${p.diagram ? `<h3 class="p-h">ARCHITECTURE</h3><div class="diagram">${DIAGRAMS[p.diagram]}</div>` : ""}
      <h3 class="p-h">TECHNOLOGIES</h3><div class="tags">${p.tech.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      ${p.results ? `<h3 class="p-h">RESULTS</h3><div class="stats">${p.results.map((r) => `<div class="stat"><b>${r[0]}</b><span>${r[1]}</span></div>`).join("")}</div><p class="note">${esc(p.resultsNote || "")}</p>` : ""}
      ${media(p)}`;
  }
  function media(p) {
    const imgs = p.images.map((im) => ["assets/projects/" + im[0], im[1]]).concat(p.remoteImages || []);
    const demo = p.links && p.links.find((l) => /live|play|try|visit/i.test(l[0]));
    if (imgs.length) return `<h3 class="p-h">GALLERY</h3><div class="gallery">${imgs.map((im) => `<figure data-full="${im[0]}" data-cap="${esc(im[1])}"><img src="${im[0]}" alt="${esc(im[1])}" loading="lazy"><figcaption>${esc(im[1])}</figcaption></figure>`).join("")}</div>`;
    if (demo) return `<h3 class="p-h">TRY IT</h3><a class="democall" href="${demo[1]}" target="_blank" rel="noopener"><span class="democall-icon">${p.icon || "▶"}</span><span><b>${esc(demo[0])}</b><small>Opens in a new tab · runs in your browser${/hand|pose|mirror|camera/i.test(p.tech.join(" ")) ? " · camera stays on your device" : ""}</small></span><span class="democall-go">↗</span></a>`;
    return `<h3 class="p-h">MEDIA</h3><div class="pending">${esc(p.pending || "Photos and a demo video of this project are coming soon.")}</div>`;
  }

  const R = {
    technova(pl) {
      return head(pl) + `<p class="p-text">Every technology below links back to where I actually used it. Tap one to see the evidence.</p>
        ${SKILLS.map((g, gi) => `<div class="sgroup"><h5>${g.group}</h5><div class="tags">${g.items.map((s, si) => `<button class="skill tag ${s[1].length ? "" : "noev"}" data-skill="${gi}-${si}">${esc(s[0])}</button>`).join("")}</div><div class="skill-ev" id="ev-${gi}"></div></div>`).join("")}
        <h3 class="p-h">CURRENTLY EXPLORING</h3><p class="p-text">Areas I'm experimenting with — not presented as professional-level experience.</p>
        <div class="tags">${EXPLORING.map((t) => `<span class="tag" style="border-style:dashed">${esc(t)}</span>`).join("")}</div>`;
    },
    project9(pl) {
      return head(pl) + `<p class="p-text">Every small moon orbiting PROJECT-9 is one mission file — the big glowing one is the flagship. Status labels show what was a professional project, an academic build, a hackathon prototype or a concept.</p>
        ${projList(PROJECTS.map((p) => p.id))}`;
    },
    nebula(pl) {
      return head(pl) + `<p class="p-text">Where the machines learn to see and read: <strong>OCR</strong>, <strong>document classification</strong>, <strong>image-based disease detection</strong>, <strong>card recognition</strong> and real-time <strong>hand tracking</strong>.</p>
        <div class="tags" style="margin:14px 0 4px">${["Machine Learning", "PyTorch", "Tesseract OCR", "Image classification", "AWS SageMaker", "Computer vision", "MediaPipe hand tracking", "Pose tracking"].map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        <h3 class="p-h">LIVE EXPERIMENT</h3>
        <div class="venture wide" style="--vc:#b07cff"><small>Computer vision · runs in your browser</small><h4>Steer this ship with your hand</h4>
        <p>Turn on hand tracking and your hand becomes a mouse: point at a planet and hold still to fly there. Video is processed on your device — nothing is uploaded or recorded.</p>
        <div class="vlinks"><button class="btn btn-primary btn-sm" data-act="gesture">Try hand control</button></div></div>
        <h3 class="p-h">COMPUTER-VISION SPOTLIGHT</h3>${projList(["chkoun"])}
        <h3 class="p-h">HAND & CAMERA EXPERIMENTS — PLAY THEM LIVE</h3>${projList(["stick", "airpiano", "mirrorfit", "handpose"])}
        <h3 class="p-h">AI MISSIONS</h3>${projList(["aisa", "olive", "phoenix"])}`;
    },
    orbital(pl) {
      const e = byId("energy");
      return head(pl) + `<p class="p-text">Real hardware lives here: microcontrollers, sensors, gateways, protocols — and the energy grid from my final-year project.</p>
        <div class="tags" style="margin:14px 0">${["ESP32", "Raspberry Pi 4", "Arduino", "PZEM-004T", "MQ-4", "Ultrasonic sensors", "MQTT", "TLS", "Node-RED", "Wi-Fi", "GPRS", "Bluetooth", "Embedded C"].map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        <h3 class="p-h">FLAGSHIP · ENERGY GRID</h3><div class="diagram">${DIAGRAMS.energy}</div>
        <div class="stats" style="margin-top:12px">${e.results.map((r) => `<div class="stat"><b>${r[0]}</b><span>${r[1]}</span></div>`).join("")}</div>
        <div style="margin-top:12px"><button class="btn btn-ghost btn-sm" data-proj="energy">Open the full mission file →</button></div>
        <h3 class="p-h">MORE CONNECTED DEVICES</h3>${projList(["home", "gas", "bins", "phoenix"])}`;
    },
    origin(pl, tab = "about") {
      const tabs = [["about", "About"], ["journey", "Journey"], ["certs", "Certifications"], ["life", "Beyond work"]];
      let body = "";
      if (tab === "about") body = `<div class="about-hero"><div class="duo"><img class="real" src="assets/azi/photo.jpg" alt="Photo of Mohamed Aziz Allegue"><img class="toon" src="assets/azi/smile.png" alt="Captain Azi"></div>
          <div><h3 style="font-size:1.25rem;margin-bottom:4px">${PROFILE.name}</h3><p class="p-text" style="margin:0">${PROFILE.title} · ${PROFILE.location}</p></div></div>
          ${PROFILE.summary.map((s) => `<p class="p-text">${esc(s)}</p>`).join("")}
          <h3 class="p-h">EDUCATION</h3><div class="rows">
          <div class="row"><span><strong>Applied Licence (BSc) — Embedded Systems & IoT</strong><br><small style="color:var(--ink3)">Université Centrale Privée des Sciences Informatiques et des Télécommunications</small></span><span>2023 – 2025<br>Très Bien</span></div>
          <div class="row"><span><strong>Baccalaureate in Mathematics</strong><br><small style="color:var(--ink3)">Lycée Route de la Plage, Soliman</small></span><span>2021</span></div></div>
          <h3 class="p-h">LANGUAGES</h3><div class="rows">${LANGUAGES.map((l) => `<div class="row"><span>${l[0]}</span><span>${esc(l[1])}</span></div>`).join("")}</div>`;
      if (tab === "journey") body = `<div class="tl">${TIMELINE.map((t) => `<div class="tl-item"><time>${t[0]}</time><h5>${esc(t[1])}</h5><p>${esc(t[2])}</p></div>`).join("")}</div>`;
      if (tab === "certs") body = `<p class="p-text">Tap a certificate to open the original document.</p><div class="certs">${CERTS.map((c) => `<a class="cert" href="${c[3] || "assets/certs/" + c[0] + ".pdf"}" target="_blank" rel="noopener"><img src="assets/certs/${c[0]}.jpg" alt="" loading="lazy"><b>${esc(c[1])}</b><span>${esc(c[2])}</span></a>`).join("")}</div>`;
      if (tab === "life") body = `<h3 class="p-h" style="margin-top:8px">LEADERSHIP & VOLUNTEERING</h3><div class="rows">${LEADERSHIP.map((l) => `<div class="row" style="flex-direction:column;gap:4px"><strong>${l[0]}</strong><span style="text-align:left">${esc(l[1])}</span></div>`).join("")}</div>
          <h3 class="p-h">INTERESTS</h3><div class="pillrow">${INTERESTS.map((i) => `<span class="tag">${i}</span>`).join("")}</div>`;
      return head(pl) + `<div class="tabs">${tabs.map((t) => `<button class="tab ${t[0] === tab ? "active" : ""}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</div><div style="margin-top:18px">${body}</div>`;
    },
    unknown(pl) {
      return head(pl) + `<p class="p-text">Engineering isn't the only thing I build. Brands, games, stories and strange prototypes — side ventures and experiments, kept separate from my engineering work.</p>
        <div class="vgrid" style="margin-top:16px">${VENTURES.map((v, i) => `<div class="venture ${i === 0 || i === 1 ? "wide" : ""}" style="--vc:${v.color}"><small>${esc(v.kind)}</small><h4>${esc(v.name)}</h4><em>${esc(v.line)}</em><p>${esc(v.text)}</p>${v.links.length ? `<div class="vlinks">${v.links.map((l) => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]} ↗</a>`).join("")}</div>` : ""}</div>`).join("")}</div>
        <div class="quote">“Some ideas are still being built. That's the interesting part.”</div>`;
    }
  };

  let current = null;
  const Panel = {
    open(id, opt = {}) {
      const pl = planetById(id); current = id;
      document.documentElement.style.setProperty("--accent", pl.colors[1]);
      if (opt.project) inner.innerHTML = projectDetail(byId(opt.project), id === "project9" ? "project9" : id);
      else inner.innerHTML = R[id](pl, opt.tab);
      panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); panel.inert = false; document.body.classList.add("panel-open");
      panel.scrollTop = 0; if (opt.focus !== false) panel.focus({ preventScroll: true });
    },
    close() { if (panel.contains(document.activeElement)) document.activeElement.blur(); panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true"); panel.inert = true; document.body.classList.remove("panel-open"); current = null; },
    get current() { return current; }
  };
  $("#panelClose").addEventListener("click", () => World.goHub());
  panel.addEventListener("click", (e) => {
    const t = e.target.closest("[data-proj],[data-back],[data-tab],[data-skill],[data-act],[data-goproj],figure[data-full]");
    if (!t) return;
    if (t.dataset.proj) { Audio2.blip(880, 0.05); Panel.open(current, { project: t.dataset.proj }); if (t.dataset.proj === "energy") World.highlightProject && World.highlightProject("energy"); }
    else if (t.dataset.back) Panel.open(t.dataset.back);
    else if (t.dataset.tab) Panel.open("origin", { tab: t.dataset.tab });
    else if (t.dataset.act === "gesture") Gesture.ask();
    else if (t.dataset.goproj) World.goPlanet("project9", { project: t.dataset.goproj });
    else if (t.dataset.skill) {
      const [gi, si] = t.dataset.skill.split("-").map(Number), s = SKILLS[gi].items[si], ev = $("#ev-" + gi);
      panel.querySelectorAll(".skill.active").forEach((x) => x.classList.remove("active"));
      if (!s[1].length) { ev.classList.add("show"); ev.innerHTML = `<strong>${esc(s[0])}</strong> — listed on my CV; a showcase project is on the way.`; return; }
      t.classList.add("active"); ev.classList.add("show");
      ev.innerHTML = `<strong>${esc(s[0])}</strong> used in: ` + s[1].map((id) => `<button data-goproj="${id}">${esc(byId(id).title)}</button>`).join("");
    } else if (t.dataset.full) openLightbox(t.dataset.full, t.dataset.cap);
  });

  /* ================= LIGHTBOX / MODAL ================= */
  const lb = $("#lightbox");
  function openLightbox(src, cap) { lb.querySelector("img").src = src; lb.querySelector("p").textContent = cap || ""; lb.querySelector("img").alt = cap || ""; lb.inert = false; lb.classList.add("open"); }
  lb.addEventListener("click", () => { lb.classList.remove("open"); lb.inert = true; });
  const modal = $("#modal");
  let lastFocus = null;
  function openModal(html) { lastFocus = document.activeElement; $("#modalBody").innerHTML = html; modal.inert = false; modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); const f = modal.querySelector("#modalBody a, #modalBody button") || modal.querySelector(".modal-x"); f && f.focus(); }
  function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); modal.inert = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest(".modal-x") || e.target.closest("[data-close]")) closeModal(); });
  function openContact() {
    const L = PROFILE.links;
    openModal(`<h3>Open a channel</h3><p>Want to talk about IoT, embedded systems, AI or a creative project? Reach me here.</p>
      <div class="contact-list">
        <a href="mailto:${L.email}">Email <span>${L.email}</span></a>
        <a href="${L.linkedin}" target="_blank" rel="noopener">LinkedIn <span>mohamed-aziz-allegue ↗</span></a>
        <a href="${L.github}" target="_blank" rel="noopener">GitHub <span>lewin007 ↗</span></a>
        <a href="${L.instagram}" target="_blank" rel="noopener">Instagram <span>med_aziz_007 ↗</span></a>
        <a href="${L.devInstagram}" target="_blank" rel="noopener">Dev Instagram <span>the_tunisian_developper ↗</span></a>
      </div>`);
  }

  /* ================= GESTURE PERMISSION (logic in app.js) ================= */
  const Gesture = {
    seenGuide: false,
    ask() {
      if (window.World && World.gestureActive()) { World.stopGesture(); return; }
      this.guide(false);
    },
    guide(running) {
      openModal(`<h3>Fly with your hand ✋</h3><p>Your hand becomes a mouse. No special gestures to learn.</p>
        <ol class="g-steps">
          <li><span class="g-ico g-anim-raise">✋</span><div><b>Raise one hand</b><small>Palm towards the camera, about an arm's length away.</small></div></li>
          <li><span class="g-ico g-anim-move">👆</span><div><b>Point to move the glowing cursor</b><small>It follows your index finger across the screen.</small></div></li>
          <li><span class="g-ico g-ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/></svg></span><div><b>Hold still for 1 second to click</b><small>Works on planets, buttons and the ✕. The ring fills up, then it clicks.</small></div></li>
          <li><span class="g-ico">🤏</span><div><b>Shortcuts</b><small>Pinch thumb + index = instant click · Fist ✊ = go back · Cursor at the top or bottom of a panel = scroll.</small></div></li>
        </ol>
        <p class="g-privacy">🔒 The video never leaves your device. Nothing is recorded. Mouse, keyboard and touch keep working.</p>
        <div class="modal-actions">${running ? `<button class="btn btn-primary" data-close>Got it</button>` : `<button class="btn btn-primary" id="gOk">Turn on camera</button><button class="btn btn-ghost" data-close>Not now</button>`}</div>`);
      const ok = $("#gOk"); if (ok) ok.addEventListener("click", () => { closeModal(); World.startGesture(); });
    }
  };

  /* ================= CLASSIC VIEW ================= */
  const classic = $("#classic");
  function buildClassic() {
    const L = PROFILE.links;
    const proj = (p) => `<div class="c-proj"><div style="display:flex;gap:6px;flex-wrap:wrap">${p.flagship ? '<span class="badge flagship">Flagship</span>' : ""}${badge(p)}</div>
      <h3>${esc(p.title)}</h3><p><strong style="color:var(--ink)">${esc([p.org, p.period].filter(Boolean).join(" · "))}</strong></p><p>${esc(p.tagline)}</p>
      <ul class="blist" style="margin-bottom:10px">${p.contribution.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      ${p.results ? `<p>Reported results: ${p.results.map((r) => r[0] + " " + r[1]).join(" · ")}</p>` : ""}
      <div class="tags">${p.tech.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>${p.links ? `<div class="plinks" style="margin:12px 0 0">${p.links.map((l) => `<a class="btn btn-ghost btn-sm" href="${l[1]}" target="_blank" rel="noopener">${esc(l[0])} ↗</a>`).join("")}</div>` : ""}</div>`;
    classic.innerHTML = `<div class="c-wrap">
      <div class="c-top"><strong style="font-family:var(--display);letter-spacing:.1em">AZIZ ALLEGUE</strong>
        <nav class="c-nav"><a href="#c-about">About</a><a href="#c-projects">Projects</a><a href="#c-skills">Skills</a><a href="#c-exp">Experience</a><a href="#c-ventures">Ventures</a><a href="#c-contact">Contact</a></nav>
        <button class="btn btn-primary btn-sm" id="classicBack">🚀 Enter the universe</button></div>
      <section class="c-hero" id="c-about"><img src="assets/azi/photo.jpg" alt="Mohamed Aziz Allegue">
        <div><p class="p-kicker" style="color:var(--cyan)">${PROFILE.title.toUpperCase()}</p><h1>${PROFILE.name}</h1><p class="p-sub">${PROFILE.tagline}</p>${PROFILE.summary.map((s) => `<p class="p-text">${esc(s)}</p>`).join("")}</div></section>
      <section class="c-sec" id="c-projects"><h2>Projects</h2>${PROJECTS.map(proj).join("")}</section>
      <section class="c-sec" id="c-skills"><h2>Skills</h2>${SKILLS.map((g) => `<div class="sgroup"><h5>${g.group}</h5><div class="tags">${g.items.map((s) => `<span class="tag">${esc(s[0])}</span>`).join("")}</div></div>`).join("")}
        <div class="sgroup"><h5>Exploring</h5><div class="tags">${EXPLORING.map((t) => `<span class="tag" style="border-style:dashed">${t}</span>`).join("")}</div></div></section>
      <section class="c-sec" id="c-exp"><h2>Experience & education</h2><div class="tl">${TIMELINE.map((t) => `<div class="tl-item"><time>${t[0]}</time><h5>${esc(t[1])}</h5><p>${esc(t[2])}</p></div>`).join("")}</div>
        <h3 class="p-h">LANGUAGES</h3><div class="rows">${LANGUAGES.map((l) => `<div class="row"><span>${l[0]}</span><span>${esc(l[1])}</span></div>`).join("")}</div>
        <h3 class="p-h">CERTIFICATIONS</h3><div class="certs">${CERTS.map((c) => `<a class="cert" href="${c[3] || "assets/certs/" + c[0] + ".pdf"}" target="_blank" rel="noopener"><img src="assets/certs/${c[0]}.jpg" alt="" loading="lazy"><b>${esc(c[1])}</b><span>${esc(c[2])}</span></a>`).join("")}</div>
        <h3 class="p-h">LEADERSHIP</h3><div class="rows">${LEADERSHIP.map((l) => `<div class="row"><span>${l[0]}</span><span>${esc(l[1])}</span></div>`).join("")}</div></section>
      <section class="c-sec" id="c-ventures"><h2>Ventures & experiments</h2><div class="vgrid">${VENTURES.map((v) => `<div class="venture" style="--vc:${v.color}"><small>${esc(v.kind)}</small><h4>${esc(v.name)}</h4><em>${esc(v.line)}</em><p>${esc(v.text)}</p>${v.links.length ? `<div class="vlinks">${v.links.map((l) => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]} ↗</a>`).join("")}</div>` : ""}</div>`).join("")}</div></section>
      <section class="c-sec" id="c-contact"><h2>Contact</h2><div class="contact-list">
        <a href="mailto:${L.email}">Email <span>${L.email}</span></a><a href="${L.linkedin}" target="_blank" rel="noopener">LinkedIn <span>↗</span></a><a href="${L.github}" target="_blank" rel="noopener">GitHub <span>↗</span></a><a href="${L.instagram}" target="_blank" rel="noopener">Instagram <span>med_aziz_007 ↗</span></a></div></section></div>`;
    $("#classicBack").addEventListener("click", closeClassic);
  }
  function openClassic() { if (!classic.innerHTML) buildClassic(); classic.inert = false; classic.classList.add("open"); classic.setAttribute("aria-hidden", "false"); classic.scrollTop = 0; Comms.cancel(); $("#classicBack").focus(); }
  function closeClassic() { classic.classList.remove("open"); classic.setAttribute("aria-hidden", "true"); classic.inert = true; if (window.World) World.fromClassic(); }

  /* ================= DOCK ================= */
  const dock = $("#dock");
  dock.innerHTML = PLANETS.map((p, i) => `<button class="dock-btn" data-i="${i}" data-planet="${p.id}" title="${p.name} — ${p.sub}"><i style="background:radial-gradient(circle at 35% 30%,${p.colors[2]},${p.colors[1]} 55%,${p.colors[0]})"></i><span>${p.name}</span></button>`).join("");
  dock.addEventListener("click", (e) => { const b = e.target.closest("[data-planet]"); if (b) World.goPlanet(b.dataset.planet); });
  dock.addEventListener("mouseover", (e) => { const b = e.target.closest("[data-i]"); if (b) World.setFocus(+b.dataset.i, true); });

  /* top bar */
  document.querySelectorAll("#topbar [data-go]").forEach((b) => b.addEventListener("click", () => b.dataset.go === "hub" ? World.goHub() : World.goPlanet(b.dataset.go, { tab: b.dataset.tab })));
  $("#topbar [data-open=contact]").addEventListener("click", openContact);
  $("#brandBtn").addEventListener("click", () => World.goHub());
  $("#soundBtn").addEventListener("click", () => { Audio2.init(); Audio2.toggle(); });
  $("#musicBtn").addEventListener("click", () => { Audio2.init(); Audio2.toggleMusic(); });
  $("#classicBtn").addEventListener("click", openClassic);
  $("#classicFromLoader").addEventListener("click", () => { openClassic(); document.getElementById("loader").classList.add("gone"); });
  $("#gestureBtn").addEventListener("click", () => Gesture.ask());

  window.UI = { Audio: Audio2, Comms, Panel, hubActions, askMenu, openContact, openClassic, closeClassic, openModal, closeModal, Gesture, $, esc };
})();
