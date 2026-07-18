(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const app = $("app");
  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const hud = $("hud");
  const touchControls = $("touchControls");

  const screens = {
    title: $("titleScreen"), brief: $("briefScreen"), dialog: $("dialogScreen"), dig: $("digScreen"),
    identify: $("identifyScreen"), theft: $("theftScreen"), complete: $("levelCompleteScreen"),
    jury: $("juryScreen"), result: $("resultScreen"), pause: $("pauseScreen"), help: $("helpScreen"), records: $("recordsScreen")
  };

  const ui = {
    levelNumber: $("levelNumber"), location: $("locationLabel"), objective: $("objectiveLabel"), stoneCount: $("stoneCount"),
    dangerPanel: $("dangerPanel"), dangerFill: $("dangerFill"), dangerState: $("dangerState"), bossPanel: $("bossPanel"),
    bossName: $("bossName"), bossFill: $("bossFill"), bossPhase: $("bossPhase"), combo: $("comboBadge"),
    hint: $("contextHint"), toast: $("toast"), actionIcon: $("actionIcon"), actionLabel: $("actionLabel")
  };

  const SAVE_KEY = "lovecVltavinuFullSaveV7";
  const RECORD_KEY = "lovecVltavinuFullRecordsV7";
  const CAMERA_ZOOM = 1.5;
  const isTouch = navigator.maxTouchPoints > 0 || "ontouchstart" in window || matchMedia("(pointer:coarse)").matches;

  const memoryStorage = new Map();
  const storage = {
    get(key) {
      try { const value = localStorage.getItem(key); if (value !== null) memoryStorage.set(key, value); return value ?? memoryStorage.get(key) ?? null; }
      catch { return memoryStorage.get(key) ?? null; }
    },
    set(key, value) {
      memoryStorage.set(key, value);
      try { localStorage.setItem(key, value); } catch {}
      return true;
    },
    remove(key) {
      memoryStorage.delete(key);
      try { localStorage.removeItem(key); } catch {}
    }
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const normalizeAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));

  const LEVELS = [
    {
      id: "chlum", location: "Chlum", title: "Chlum po dešti", theme: "field", music: "field",
      context: "Noční déšť omyl rozorané pole a na povrchu se mohou objevit zelené záblesky. Pole ale není veřejné hřiště a bez souhlasu by sběr nedával smysl.",
      reason: "Václav zná terén, ví, kde je zaseto, a povolí ti sběr jen v bezpečné části. Kvalitní povrchové kusy vytvoří základ sbírky pro porotu ve Slávii.",
      tasks: ["Promluv s Václavem a získej souhlas.", "Rozhlédnutím odhal čtyři nálezová místa.", "Vyhni se traktoru a odejdi zeleným výjezdem."],
      completion: "Povolený sběr na Chlumu přidal do sbírky první dokumentované kusy."
    },
    {
      id: "locenice", location: "Ločenice", title: "Ločenice: písčitý bor", theme: "pine", music: "meadow",
      context: "Řídký borový les stojí na světlém písčitém podloží. Mezi pravými vltavíny se tu snadno zamění lahvové sklo a moderní střepy.",
      reason: "Porota nehodnotí jen množství. Správné určení pravosti chrání sbírku před padělkem a odlišuje zkušeného sběratele od náhodného nálezce.",
      tasks: ["Rozhlédni se a prozkoumej šest vzorků.", "Správně urči alespoň pět vzorků.", "Do sbírky získej nejméně tři pravé vltavíny."],
      completion: "Ločenice prověřila schopnost odlišit přírodní impaktní sklo od obyčejného střepu."
    },
    {
      id: "nesmen", location: "Nesměň", title: "Nesměň: lesní sondy", theme: "forest", music: "forest",
      context: "V lesní půdě jsou povolené tři malé průzkumné díry. Lesník Milan trvá na tom, že každá musí být po prohlédnutí zahrabána.",
      reason: "Nezahrabané díry ničí lokalitu a ohrožují zvěř i lidi. Dokumentovaný a šetrný nález má na výstavě větší hodnotu než anonymní kus bez původu.",
      tasks: ["Promluv s lesníkem Milanem.", "Vykopej tři označené díry.", "Každou díru ihned zahrab a opusť les bez otevřeného výkopu."],
      completion: "Nesměň přidala dokumentované nálezy bez zanechání škody v lese."
    },
    {
      id: "besednice", location: "Besednice", title: "Besednice: ježková vrstva", theme: "quarry", music: "night",
      context: "Rozrytá těžební plocha je plná pásových stop, valů a starých děr. Tři indicie ukazují k vrstvě, kde může ležet vzácný besednický ježek.",
      reason: "Ježkovitý vltavín může rozhodnout celou soutěž. Lokalitu ale sleduje Krystalový Karel, který se pokusí nález ukrást.",
      tasks: ["Najdi tři stopy k ježkové vrstvě.", "Vykopej vzácný besednický ježek.", "Po krádeži sleduj Karlův sprint, vyhni se svítilně a chyť ho ve zranitelné fázi."],
      completion: "Besednický ježek je zpět ve sbírce a představuje její nejvzácnější kus."
    },
    {
      id: "malse", location: "Malše a Slávie", title: "Finále: Na zelené vlně", theme: "city", music: "city",
      context: "Na nábřeží Malše se blíží začátek akce. Tři dokumenty ke sbírce se rozsypaly po cestě a Feták Franta se snaží získat poslední z nich.",
      reason: "Bez fotografií, hmotností a souhlasů nebude porota ve Slávii uznávat původ kamenů. Cílem celé výpravy je dorazit na Na zelené vlně s nejlepší možnou sbírkou.",
      tasks: ["Seber tři dokumenty ke sbírce.", "Získej poslední dokument od Franty.", "Vstup do KD Slávie a vyber tři nejlepší vltavíny pro porotu."],
      completion: "Sbírka dorazila kompletní do KD Slávie na akci Na zelené vlně."
    }
  ];

  const CHARACTERS = {
    player: { name: "Lovec", coat: "#3f7952", trim: "#7eb98e", pants: "#27383e", skin: "#c99069", hair: "#223128", hat: "#183a29", body: 1, accessory: "backpack" },
    vaclav: { name: "Václav", coat: "#8b6745", trim: "#bc9563", pants: "#344047", skin: "#c9926d", hair: "#6f5233", hat: "#947548", body: 1.08, accessory: "mustache" },
    petra: { name: "Petra", coat: "#6b5b7e", trim: "#c29c56", pants: "#343943", skin: "#cf966f", hair: "#a34f32", hat: null, body: .95, accessory: "scarf" },
    milan: { name: "Milan", coat: "#486b49", trim: "#7ba06e", pants: "#2d3b3d", skin: "#bf865e", hair: "#49392d", hat: "#2c432f", body: 1.08, accessory: "beard" },
    jana: { name: "Jana", coat: "#365c73", trim: "#8eb0bd", pants: "#30373d", skin: "#d09a74", hair: "#4a2d25", hat: null, body: .96, accessory: "clipboard" },
    police: { name: "Policista", coat: "#315f8b", trim: "#75a0c6", pants: "#243641", skin: "#c88f69", hair: "#263b4c", hat: "#213a50", body: 1.04, accessory: "badge" },
    karel: { name: "Krystalový Karel", coat: "#713b38", trim: "#c56d5e", pants: "#36282d", skin: "#b87955", hair: "#30231f", hat: "#211b1a", body: 1.24, accessory: "flashlight" },
    franta: { name: "Feták Franta", coat: "#5e466f", trim: "#a978b6", pants: "#312b37", skin: "#b98362", hair: "#342529", hat: "#2a2228", body: 1.2, accessory: "documents" }
  };

  class AudioManager {
    constructor() {
      this.enabled = true; this.track = null; this.ctx = null; this.master = null;
      this.volume = .26; this.fadeTimer = 0;
      this.files = Object.fromEntries(["field","meadow","forest","night","city"].map((n) => [n, `./assets/audio/music/${n}.wav`]));
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = .42; this.master.connect(this.ctx.destination); }
      }
      this.ctx?.resume?.().catch(() => {});
    }
    fade(target, duration = 350, done = null) {
      if (!this.track) { done?.(); return; }
      clearInterval(this.fadeTimer); const start = this.track.volume; const at = performance.now();
      this.fadeTimer = setInterval(() => { const p = Math.min(1, (performance.now() - at) / duration); this.track.volume = start + (target - start) * p; if (p >= 1) { clearInterval(this.fadeTimer); this.fadeTimer = 0; done?.(); } }, 24);
    }
    play(theme) {
      if (!this.files[theme]) return;
      if (this.track?.dataset.theme === theme) { if (this.enabled) this.track.play().catch(() => {}); return; }
      const switchTrack = () => {
        this.track?.pause();
        const a = new Audio(this.files[theme]); a.loop = true; a.volume = 0; a.dataset.theme = theme; this.track = a;
        if (this.enabled) a.play().then(() => this.fade(this.volume, 650)).catch(() => {});
      };
      if (this.track && !this.track.paused) this.fade(0, 180, switchTrack); else switchTrack();
    }
    pause() { this.track?.pause(); }
    resume() { if (this.enabled) this.track?.play().catch(() => {}); }
    toggle() { this.enabled = !this.enabled; if (this.enabled) this.resume(); else this.pause(); return this.enabled; }
    tone(freq, duration = .1, type = "triangle", volume = .1, delay = 0, slide = 0) {
      if (!this.enabled || !this.ctx || !this.master) return;
      const t = this.ctx.currentTime + delay; const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t); if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + duration);
      gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(volume, t + .008); gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
      osc.connect(gain); gain.connect(this.master); osc.start(t); osc.stop(t + duration + .03);
    }
    noise(duration = .08, volume = .05) {
      if (!this.enabled || !this.ctx || !this.master) return;
      const n = Math.floor(this.ctx.sampleRate * duration), buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(); src.buffer = buffer; gain.gain.value = volume; src.connect(gain); gain.connect(this.master); src.start();
    }
    sfx(name) {
      const f = {
        look: () => { this.tone(300,.16,"sine",.05,0,380); this.tone(620,.18,"sine",.04,.08,210); },
        dig: () => { this.noise(.1,.08); this.tone(78,.12,"triangle",.04); },
        good: () => { this.tone(590,.13,"triangle",.07); this.tone(880,.17,"sine",.055,.07); },
        rare: () => [523,659,784,1047].forEach((x,i) => this.tone(x,.25,"triangle",.065,i*.065)),
        bad: () => { this.tone(180,.2,"square",.05,0,-60); this.noise(.09,.04); },
        alert: () => { this.tone(720,.08,"square",.05); this.tone(510,.1,"square",.04,.1); },
        hit: () => { this.tone(110,.2,"sawtooth",.055); this.noise(.12,.06); },
        win: () => [392,494,587,784].forEach((x,i) => this.tone(x,.34,"triangle",.07,i*.1)),
        click: () => this.tone(360,.05,"square",.03)
      }; f[name]?.();
    }
  }
  const audio = new AudioManager();

  function freshState() {
    return {
      version: "7.0.0", levelIndex: 0, score: 0, stones: [], heat: 0, combo: 1, comboTimer: 0,
      permit: {}, completed: [], stats: { finds: 0, correct: 0, buried: 0, caught: 0, bosses: 0 }, startedAt: Date.now()
    };
  }

  let state = freshState();
  let mode = "menu";
  let world = null;
  let player = { x: 0, y: 0, r: 18, angle: 0, step: 0, invulnerable: 0 };
  let camera = { x: 0, y: 0, zoom: CAMERA_ZOOM };
  let viewport = { w: innerWidth, h: innerHeight, dpr: 1 };
  let nearest = null;
  let keys = new Set();
  let joystick = { x: 0, y: 0 };
  let actionCooldown = 0;
  let lookCooldown = 0;
  let last = performance.now();
  let toastTimer = 0;
  let dialog = null;
  let currentDig = null;
  let digPhase = 0;
  let digDirection = 1;
  let digSuccess = 0;
  let currentSample = null;
  let jurySelection = new Set();
  let dangerActive = false;
  let dangerSource = "";
  let dangerExposure = 0;
  let bossIntroProtection = 0;
  let screenShake = 0;
  let flash = 0;
  let particles = [];
  let resumeSnapshot = null;

  function showOnly(screen) {
    Object.values(screens).forEach((s) => s.classList.remove("visible"));
    if (screen) screen.classList.add("visible");
  }

  function setPlaying(active) {
    hud.classList.toggle("hidden", !active);
    touchControls.classList.toggle("hidden", !active || !isTouch);
  }

  function resize() {
    const rect = app.getBoundingClientRect(); const w = Math.max(1, Math.round(rect.width || innerWidth)); const h = Math.max(1, Math.round(rect.height || innerHeight));
    const native = devicePixelRatio || 1; const budget = isTouch ? 1900000 : 3200000; const dpr = Math.max(1, Math.min(2, native, Math.sqrt(budget / Math.max(1, w * h))));
    viewport = { w, h, dpr }; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.width = "100%"; canvas.style.height = "100%";
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.imageSmoothingEnabled = true;
  }

  function captureLevel(){
    if(!world)return null;
    return {id:world.id,runtime:JSON.parse(JSON.stringify(world.runtime)),player:{x:player.x,y:player.y,angle:player.angle},hotspots:world.hotspots.map(h=>({...h})),items:world.items.map(i=>({...i})),npcs:world.npcs.map(n=>({...n})),boss:world.boss?JSON.parse(JSON.stringify(world.boss)):null};
  }
  function restoreLevel(snap){
    if(!snap||snap.id!==world.id)return;
    world.runtime={...world.runtime,...snap.runtime};world.hotspots=snap.hotspots||world.hotspots;world.items=snap.items||world.items;world.npcs=snap.npcs||world.npcs;world.boss=snap.boss||null;
    if(snap.player){player.x=snap.player.x;player.y=snap.player.y;player.angle=snap.player.angle||player.angle;}
    updateCamera();updateHUD();
  }
  function save(includeLevel=true) { if(includeLevel&&world&&["playing","dialog","dig","identify","theft","pause"].includes(mode))state.currentLevel=captureLevel();storage.set(SAVE_KEY, JSON.stringify(state)); refreshContinue(); }
  function load() {
    try { const v = JSON.parse(storage.get(SAVE_KEY) || "null"); if (!v || !Array.isArray(v.stones)) return false; state = { ...freshState(), ...v, stats: { ...freshState().stats, ...(v.stats || {}) } }; resumeSnapshot=state.currentLevel||null; return true; } catch { return false; }
  }
  function refreshContinue() { $("continueButton").classList.toggle("hidden", !storage.get(SAVE_KEY)); }
  function records() { try { return JSON.parse(storage.get(RECORD_KEY) || "[]"); } catch { return []; } }
  function addRecord(score, title) { const rows = records(); rows.push({ score, title, stones: state.stones.length, date: new Date().toISOString() }); rows.sort((a,b) => b.score - a.score); storage.set(RECORD_KEY, JSON.stringify(rows.slice(0,10))); }

  function haptic(pattern = 10) { try { navigator.vibrate?.(pattern); } catch {} }
  function toast(text, type = "", duration = 1500) {
    clearTimeout(toastTimer); ui.toast.textContent = text; ui.toast.className = `toast show ${type}`;
    toastTimer = setTimeout(() => ui.toast.className = "toast", duration);
  }

  function stone(locality, rarity = "common", documented = true) {
    const table = { common: [.7,2.4,420], good: [2.1,5.8,900], rare: [4.2,9.6,1900], hedgehog: [7,15,4200] }[rarity];
    const weight = +(rand(table[0], table[1])).toFixed(2); const quality = rarity === "hedgehog" ? "A+" : rarity === "rare" ? "A" : rarity === "good" ? (Math.random() < .7 ? "A" : "B") : (Math.random() < .55 ? "B" : "C");
    const names = { common: "Vltavínový úlomek", good: "Zachovalý celotvar", rare: "Vzácný splash", hedgehog: "Besednický ježek" };
    return { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name: names[rarity], locality, rarity, weight, quality, documented, value: Math.round(weight * table[2] * (documented ? 1.12 : .8)) };
  }

  function addStone(s, x, y) {
    state.stones.push(s); state.stats.finds++; state.score += Math.round(s.value * Math.max(1, state.combo * .45));
    state.combo = Math.min(6, state.combo + 1); state.comboTimer = 5.2; burst(x, y, s.rarity === "hedgehog" ? "#e6c46f" : "#73d39a", s.rarity === "common" ? 12 : 24);
    if (s.rarity === "rare" || s.rarity === "hedgehog") { screenShake = 7; flash = .18; haptic([20,35,28]); audio.sfx("rare"); }
    else audio.sfx("good");
    toast(`${s.name} · ${s.weight.toFixed(2)} g`, s.rarity === "common" ? "good" : "rare", 1800); save();
  }

  function prop(type, x, y, data = {}) { const p = { type, x, y, r: data.r || 28, active: true, ...data }; world.props.push(p); return p; }
  function npc(character, x, y, dialogueKey, data = {}) { const n = { type: "npc", character, x, y, r: 25, dialogueKey, active: true, ...data }; world.npcs.push(n); return n; }
  function hotspot(x, y, data = {}) { const h = { type: "hotspot", x, y, r: data.r || 28, active: true, revealed: Boolean(data.revealed), ttl: 0, ...data }; world.hotspots.push(h); return h; }
  function item(type, x, y, data = {}) { const i = { type, x, y, r: data.r || 24, active: true, ...data }; world.items.push(i); return i; }
  function patrol(type, points, data = {}) { const p = { type, x: points[0].x, y: points[0].y, r: data.r || 25, points, pointIndex: 1, speed: data.speed || 90, angle: 0, vision: data.vision || 0, halfAngle: data.halfAngle || .57, seesPlayer: false, active: true, ...data }; world.patrols.push(p); return p; }

  function baseWorld(level) {
    return { id: level.id, theme: level.theme, w: 1800, h: 1200, props: [], npcs: [], hotspots: [], items: [], patrols: [], hazards: [], particles: [], exit: null, boss: null, runtime: {} };
  }

  function generateLevel(index) {
    const level = LEVELS[index]; world = baseWorld(level); nearest = null; state.heat = 0; dangerExposure = 0; bossIntroProtection = 0;particles=[];screenShake=0;flash=0;ui.toast.className="toast";clearTimeout(toastTimer);
    if (level.id === "chlum") generateChlum();
    if (level.id === "locenice") generateLocenice();
    if (level.id === "nesmen") generateNesmen();
    if (level.id === "besednice") generateBesednice();
    if (level.id === "malse") generateMalse();
    camera.zoom = CAMERA_ZOOM; updateCamera(); updateHUD(); audio.play(level.music);
  }

  function generateChlum() {
    player = { x: 310, y: 1020, r: 18, angle: -Math.PI/2, step: 0, invulnerable: 0 };
    world.runtime = { permit: false, found: 0 };
    npc("vaclav", 260, 930, "vaclav");
    for (let i = 0; i < 24; i++) prop("hedgerow", 30 + i * 78, 95 + Math.sin(i*.7)*22, { r: 44 + i%3*6 });
    [[480,870],[760,690],[1040,920],[1380,610],[1560,890]].forEach((p,i) => prop("largePit",p[0],p[1],{r:48+i%2*14,angle:rand(-.35,.35)}));
    [[520,780],[790,550],[1120,760],[1430,500],[1510,800],[970,350]].forEach((p,i) => hotspot(p[0],p[1],{ rarity: i===5 ? "good" : "common", documented: true }));
    patrol("tractor", [{x:420,y:300},{x:1540,y:300},{x:1540,y:1040},{x:420,y:1040}], {speed:105,r:44});
    world.exit = { x: 1680, y: 1080, r: 58, label: "Cesta z pole" };
  }

  function makeSamples() {
    const real = [
      { real:true, text:"Olivově zelený nepravidelný kus s matnou přírodní skulptací." },
      { real:true, text:"Tmavší fragment s proměnlivou tloušťkou a protáhlou bublinou." },
      { real:true, text:"Hnědozelený drobný splash s jemnými jamkami a organickými hranami." },
      { real:true, text:"Průsvitný celotvar bez stopy po licí formě." }
    ];
    const fake = [
      { real:false, text:"Jasně zelený dokonale hladký střep s rovnou hranou." },
      { real:false, text:"Symetrická kapka s pravidelnými kulatými bublinami." },
      { real:false, text:"Lesklé lahvové sklo s opakujícím se povrchem." },
      { real:false, text:"Stejnoměrný odlitek se stopou po formě." }
    ];
    return [...real, ...fake.sort(() => Math.random() - .5).slice(0,2)].sort(() => Math.random() - .5);
  }

  function generateLocenice() {
    player = { x: 250, y: 1050, r: 18, angle: -Math.PI/2, step: 0, invulnerable: 0 };
    world.runtime = { briefed: false, inspected: 0, correct: 0, realFound: 0 };
    npc("petra", 290, 950, "petra");
    for (let i = 0; i < 46; i++) { const x = 70 + (i*137)%1660, y = 80 + (i*211)%1050; if (Math.hypot(x-900,y-600)>150) prop("pine",x,y,{scale:rand(.8,1.28),r:31}); }
    for (let i = 0; i < 20; i++) prop("sandMound", 100+(i*173)%1600, 130+(i*127)%930, {r:45+i%4*10,angle:rand(-.5,.5)});
    for (let i = 0; i < 9; i++) prop("fallenPine",180+(i*199)%1450,170+(i*241)%850,{angle:rand(-1,1),r:38});
    const samples = makeSamples();
    [[470,880],[720,680],[1010,890],[1280,620],[1510,820],[930,360]].forEach((p,i) => hotspot(p[0],p[1],{ sample:samples[i], sampleIndex:i, rarity:i===5?"good":"common" }));
    world.exit = { x: 1670, y: 120, r: 58, label: "Lesní cesta" };
  }

  function generateNesmen() {
    player = { x: 280, y: 1030, r: 18, angle: -Math.PI/2, step: 0, invulnerable: 0 };
    world.runtime = { permit:false, dug:0, buried:0, open:0 };
    npc("milan", 255, 925, "milan");
    for (let i = 0; i < 58; i++) { const x=60+(i*149)%1690,y=65+(i*191)%1070; prop(i%4===0?"pine":"tree",x,y,{scale:rand(.78,1.25),r:32}); }
    for (let i=0;i<30;i++) prop(i%3===0?"stump":"fern",90+(i*173)%1600,100+(i*113)%980,{scale:rand(.75,1.2),r:18});
    [[530,820],[970,720],[1360,450]].forEach((p,i) => hotspot(p[0],p[1],{ rarity:i===2?"good":"common", documented:true, needsBury:true, marked:true, revealed:true }));
    patrol("ranger",[{x:540,y:400},{x:1050,y:260},{x:1490,y:600},{x:1120,y:1010},{x:570,y:940}],{speed:80,vision:210,character:"milan"});
    world.exit={x:1670,y:130,r:58,label:"Lesní výjezd"};
  }

  function generateBesednice() {
    player = { x: 220, y: 1060, r:18, angle:-Math.PI/2, step:0, invulnerable:0 };
    world.runtime={clues:0,hedgehogDug:false,theftShown:false,bossStarted:false,bossDefeated:false};
    for(let i=0;i<20;i++){const edge=i%2===0;prop("pine",edge?50+(i%5)*70:1450+(i%5)*70,80+(i*151)%1050,{scale:rand(.85,1.25),r:32});}
    for(let i=0;i<22;i++)prop("earthBank",180+(i*137)%1400,150+(i*173)%870,{r:42+i%4*12,angle:rand(-.6,.6)});
    for(let i=0;i<8;i++)prop("trackMarks",250+(i*180)%1300,210+(i*113)%800,{angle:rand(-.25,.25),r:45});
    prop("excavator",1160,330,{scale:1.25,r:70,angle:.18}); prop("excavator",1460,770,{scale:1.05,r:64,angle:-.35});
    [[430,820],[980,640],[1420,930]].forEach((p,i)=>item("clue",p[0],p[1],{clueIndex:i,label:["Ostré úlomky","Pásová stopa","Jílová vrstva"][i]}));
    hotspot(880,360,{special:"hedgehog",rarity:"hedgehog",documented:true,needsBury:false,revealed:false,r:40});
    world.exit={x:1680,y:1050,r:58,label:"Výjezd z těžby"};
  }

  function generateMalse() {
    player={x:520,y:1060,r:18,angle:-Math.PI/2,step:0,invulnerable:0};
    world.runtime={documents:0,bossStarted:false,bossDefeated:false,enteredSlavie:false};
    for(let i=0;i<14;i++)prop("riversideTree",470,90+i*78,{scale:rand(.82,1.18),r:32});
    for(let i=0;i<12;i++)prop("lamp",590,80+i*92,{r:14});
    prop("bridge",345,530,{r:85,angle:.17}); prop("slavie",1460,260,{r:155,scale:1.1});
    [[720,840],[970,510],[1230,870]].forEach((p,i)=>item("document",p[0],p[1],{label:["Fotografie nálezů","Tabulka hmotností","Souhlasy vlastníků"][i]}));
    patrol("car",[{x:930,y:1120},{x:930,y:80}],{speed:145,r:28}); patrol("bike",[{x:750,y:100},{x:750,y:1100}],{speed:105,r:22});
    world.exit={x:1510,y:450,r:70,label:"Vstup do KD Slávie"};
  }

  const DIALOGUES = {
    vaclav: { character:"vaclav", name:"Václav", lines:["Po dešti se vltavíny ukážou, ale pole musí zůstat použitelné.","Máš můj souhlas. Drž se nezaseté části a dávej pozor na traktor."] },
    petra: { character:"petra", name:"Geoložka Petra", lines:["V písku leží pravé kusy i lahvové sklo.","Sleduj barvu, nepravidelnost, skulptaci a bubliny. Dokonalá symetrie je podezřelá."] },
    milan: { character:"milan", name:"Lesník Milan", lines:["Tři označená místa můžeš prohlédnout.","Každou díru ale hned zahrab. Otevřený výkop v lese nezůstane."] },
    jana: { character:"jana", name:"Organizátorka Jana", lines:["Vítej na akci Na zelené vlně v KD Slávie.","Porota čeká na tři nejlepší kusy. Rozhodne kvalita, původ a pestrost sbírky."] }
  };

  function showBrief(index = state.levelIndex) {
    const level=LEVELS[index]; mode="brief"; setPlaying(false); showOnly(screens.brief);
    $("briefKicker").textContent=`LEVEL ${index+1} / ${LEVELS.length}`; $("briefTitle").textContent=level.title; $("briefContext").textContent=level.context; $("briefReason").textContent=level.reason;
    $("briefTasks").innerHTML=level.tasks.map((t)=>`<li>${escapeHtml(t)}</li>`).join("");
    $("startLevelButton").textContent=resumeSnapshot?.id===level.id?"POKRAČOVAT V LOKALITĚ":"VSTOUPIT DO LOKALITY";
  }

  function newGame() { audio.unlock(); audio.sfx("click"); state=freshState(); resumeSnapshot=null; storage.remove(SAVE_KEY); showBrief(0); }
  function continueGame() { audio.unlock(); if(load()){state.levelIndex=clamp(state.levelIndex,0,LEVELS.length-1);showBrief(state.levelIndex);} else {storage.remove(SAVE_KEY);refreshContinue();toast("Uložený postup nelze načíst.","bad");} }
  function startLevel() { generateLevel(state.levelIndex); if(resumeSnapshot?.id===world.id)restoreLevel(resumeSnapshot);resumeSnapshot=null;mode="playing";showOnly(null);setPlaying(true);last=performance.now(); }

  function objective() {
    const r=world.runtime;
    if(world.id==="chlum") return !r.permit?"Promluv s Václavem":r.found<4?`Najdi vltavíny ${r.found}/4`:"Dojdi k výjezdu";
    if(world.id==="locenice") return !r.briefed?"Promluv s Petrou":r.inspected<6?`Prozkoumej vzorky ${r.inspected}/6`:`Správně ${r.correct}/5 · pravé ${r.realFound}/3`;
    if(world.id==="nesmen") return !r.permit?"Promluv s Milanem":r.buried<3?`Díry ${r.dug}/3 · zahrabáno ${r.buried}/3`:"Opusť les";
    if(world.id==="besednice") return r.clues<3?`Najdi stopy ${r.clues}/3`:!r.hedgehogDug?"Vykopej ježek":!r.bossDefeated?"Získej ježek od Karla":"Dojdi k výjezdu";
    if(world.id==="malse") return r.documents<3?`Dokumenty ${r.documents}/3`:!r.bossDefeated?"Získej dokument od Franty":"Vstup do Slávie";
    return "Pokračuj";
  }

  function levelReadyToExit() {
    const r=world.runtime;
    if(world.id==="chlum") return r.permit&&r.found>=4;
    if(world.id==="locenice") return r.briefed&&r.inspected>=6&&r.correct>=5&&r.realFound>=3;
    if(world.id==="nesmen") return r.permit&&r.dug>=3&&r.buried>=3&&r.open===0;
    if(world.id==="besednice") return r.bossDefeated;
    if(world.id==="malse") return r.documents>=3&&r.bossDefeated;
    return false;
  }

  function updateHUD() {
    if(!world)return; ui.levelNumber.textContent=state.levelIndex+1; ui.location.textContent=LEVELS[state.levelIndex].location.toUpperCase(); ui.objective.textContent=objective(); ui.stoneCount.textContent=state.stones.length;
    ui.dangerFill.style.width=`${clamp(state.heat,0,100)}%`; ui.dangerPanel.classList.toggle("detected",dangerActive); ui.dangerPanel.classList.toggle("warning",state.heat>=35&&state.heat<70&&!dangerActive); ui.dangerPanel.classList.toggle("critical",state.heat>=70);
    ui.dangerState.textContent=dangerActive?"ODHALENÍ":state.heat>=70?"KRITICKÉ":state.heat>=35?"POZOR":"KLID";
    ui.combo.textContent=`KOMBO ×${state.combo}`; ui.combo.classList.toggle("hidden",state.combo<=1);
    const b=world.boss; ui.bossPanel.classList.toggle("hidden",!b?.active); if(b?.active){ui.bossName.textContent=b.character==="karel"?"KRYSTALOVÝ KAREL":"FETÁK FRANTA";ui.bossFill.style.width=`${clamp((b.maxHits-b.hits)/b.maxHits*100,0,100)}%`;ui.bossPhase.textContent=b.phase==="stunned"?"TEĎ HO CHYŤ":b.stage>=3?"ZUŘIVÁ FÁZE":b.stage===2?"ZRYCHLUJE":"SLEDUJ SPRINT";}
  }

  function startDialogue(key, entity) {
    const d=DIALOGUES[key]; dialog={...d,index:0,entity,key}; mode="dialog"; setPlaying(false); showOnly(screens.dialog); renderDialog();
  }
  function renderDialog(){const d=dialog;$("dialogName").textContent=d.name;$("dialogText").textContent=d.lines[d.index];drawPortrait($("dialogPortrait"),d.character);$("dialogContinueButton").textContent=d.index===d.lines.length-1?"ROZUMÍM":"POKRAČOVAT";}
  function continueDialog(){if(!dialog)return;if(dialog.index<dialog.lines.length-1){dialog.index++;renderDialog();return;}if(dialog.key==="vaclav")world.runtime.permit=true;if(dialog.key==="petra")world.runtime.briefed=true;if(dialog.key==="milan")world.runtime.permit=true;dialog.entity.active=false;dialog=null;mode="playing";showOnly(null);setPlaying(true);updateHUD();save();}

  function drawPortrait(el, character) {
    const c=document.createElement("canvas");c.width=164;c.height=192;const g=c.getContext("2d");g.scale(2,2);drawCharacter(g,CHARACTERS[character],41,80,0,0,true);el.innerHTML="";el.append(c);
  }

  function lookAround() {
    if(lookCooldown>0){toast(`Znovu se rozhlédneš za ${lookCooldown.toFixed(1)} s`);return;}
    lookCooldown=1.5; audio.sfx("look"); let count=0; const radius=360;
    for(const h of world.hotspots){if(!h.active||h.revealed)continue;if(Math.hypot(h.x-player.x,h.y-player.y)<=radius){h.revealed=true;h.ttl=8;count++;}}
    if(world.id==="besednice"&&world.runtime.clues>=3){const h=world.hotspots.find(x=>x.special==="hedgehog");if(h){h.revealed=true;h.ttl=99;count++;}}
    toast(count?`Rozhlédnutí odhalilo ${count} stop${count===1?"u":"y"}`:"V okolí nic nového není",count?"good":"");
  }

  function beginDig(h) {
    if(world.id==="chlum"&&!world.runtime.permit){toast("Nejdřív potřebuješ souhlas Václava.","bad");return;}
    if(h.needsBury&&world.id==="nesmen"&&!world.runtime.permit){toast("Nejdřív potřebuješ souhlas lesníka.","bad");return;}
    currentDig=h;digPhase=0;digDirection=1;digSuccess=0;mode="dig";setPlaying(false);showOnly(screens.dig);$("digHits").textContent="◇ ◇ ◇";$("digDescription").textContent=h.special==="hedgehog"?"Vzácná vrstva je tvrdší. Tři přesné zásahy odkryjí ježek.":"Tři přesné zásahy odkryjí nález.";
  }
  function digTap(){if(mode!=="dig")return;const success=digPhase>=.39&&digPhase<=.61;audio.sfx("dig");screenShake=success?4:1;if(success){digSuccess++;$("digHits").textContent=[0,1,2].map(i=>i<digSuccess?"◆":"◇").join(" ");audio.sfx("good");}else{digSuccess=Math.max(0,digSuccess-1);$("digHits").textContent=[0,1,2].map(i=>i<digSuccess?"◆":"◇").join(" ");toast("Mimo správný rytmus","bad",600);}if(digSuccess>=3)setTimeout(finishDig,250);}
  function finishDig(){const h=currentDig;if(!h)return;h.active=false;h.revealed=false;const s=stone(LEVELS[state.levelIndex].location,h.rarity||"common",h.documented!==false);addStone(s,h.x,h.y);
    if(world.id==="chlum")world.runtime.found++;
    if(world.id==="nesmen"){world.runtime.dug++;world.runtime.open++;item("hole",h.x,h.y,{r:46,angle:rand(-.35,.35),origin:h});}
    if(world.id==="besednice"&&h.special==="hedgehog"){world.runtime.hedgehogDug=true;state.stones=state.stones.filter(x=>x.id!==s.id);setTimeout(showTheft,450);}
    currentDig=null;mode="playing";showOnly(null);setPlaying(true);updateHUD();save();}

  function buryHole(h){if(!h.active)return;h.active=false;world.runtime.buried++;world.runtime.open=Math.max(0,world.runtime.open-1);state.stats.buried++;state.score+=220;audio.sfx("dig");burst(h.x,h.y,"#9d7950",16);toast("Díra zahrabána","good");save();}

  function inspectSample(h){if(world.id==="locenice"&&!world.runtime.briefed){toast("Nejdřív si vyslechni Petru.","bad");return;}currentSample=h;mode="identify";setPlaying(false);showOnly(screens.identify);$("sampleTitle").textContent=h.sample.real?"Olivově zelený vzorek":"Zelený vzorek";$("sampleText").textContent=h.sample.text;$("sampleStone").style.color=h.sample.real?"#69c88a":"#39f090";}
  function answerSample(realAnswer){const h=currentSample;if(!h)return;const correct=realAnswer===h.sample.real;h.active=false;world.runtime.inspected++;if(correct){world.runtime.correct++;state.stats.correct++;state.score+=280;audio.sfx("good");toast("Správné určení","good");}else{state.combo=1;audio.sfx("bad");toast("Chybné určení","bad");}
    if(realAnswer&&h.sample.real){world.runtime.realFound++;addStone(stone("Ločenice",h.rarity||"common",true),h.x,h.y);}currentSample=null;mode="playing";showOnly(null);setPlaying(true);updateHUD();save();}

  function collectItem(i){if(i.type==="clue"){i.active=false;world.runtime.clues++;state.score+=170;audio.sfx("good");toast(`${i.label} · stopa ${world.runtime.clues}/3`,"good");if(world.runtime.clues>=3){const h=world.hotspots.find(x=>x.special==="hedgehog");if(h){h.revealed=true;h.ttl=99;}}}
    if(i.type==="document"){i.active=false;world.runtime.documents++;state.score+=220;audio.sfx("good");toast(`${i.label} · ${world.runtime.documents}/3`,"good");if(world.runtime.documents>=3&&!world.runtime.bossStarted)setTimeout(()=>startBoss("franta"),500);}
    updateHUD();save();}

  function showTheft(){world.runtime.theftShown=true;mode="theft";setPlaying(false);showOnly(screens.theft);audio.sfx("alert");haptic([30,30,30]);}
  function startBoss(character){world.runtime.bossStarted=true;const isKarel=character==="karel";world.boss={character,x:isKarel?1180:1300,y:isKarel?370:520,r:isKarel?32:31,maxHits:3,hits:0,stage:1,phase:"stalk",timer:1.3,target:{x:rand(500,1500),y:rand(180,1000)},speed:isKarel?145:160,baseSpeed:isKarel?145:160,angle:0,vision:isKarel?255:0,halfAngle:.52,seesPlayer:false,active:true,vulnerable:false,throwTimer:1.1};bossIntroProtection=1.1;mode="playing";showOnly(null);setPlaying(true);audio.sfx("alert");toast(isKarel?"Krystalový Karel utíká s ježkem!":"Franta má poslední dokument!","bad",1900);updateHUD();}

  function hitBoss(){const b=world.boss;if(!b?.active||!b.vulnerable){toast("Počkej, až se po sprintu zastaví.");return;}b.hits++;b.stage=Math.min(3,b.hits+1);b.vulnerable=false;b.phase="recover";b.timer=.55;b.speed=b.baseSpeed*(1+b.hits*.16);if(b.character==="karel"){b.vision=255+b.hits*34;b.halfAngle=.52+b.hits*.07;}audio.sfx("hit");haptic(20);burst(b.x,b.y,"#ff8c75",22);screenShake=7;state.score+=650;
    if(b.hits>=b.maxHits){b.active=false;world.runtime.bossDefeated=true;state.stats.bosses++;audio.sfx("win");if(b.character==="karel")addStone(stone("Besednice","hedgehog",true),b.x,b.y);else{world.runtime.documents=4;state.score+=1600;toast("Poslední dokument je zpět","rare");}save();}
    else toast(`Zásah ${b.hits}/${b.maxHits} · boss zrychluje`,"good");updateHUD();}

  function useExit(){if(!levelReadyToExit()){toast("Nejdřív dokonči všechny úkoly.","bad");return;}if(world.id==="malse"){if(!world.runtime.enteredSlavie){world.runtime.enteredSlavie=true;state.completed=[...new Set([...state.completed,"malse"])];state.score+=1200;state.currentLevel=null;save(false);}startDialogue("jana",{active:false});dialog.onFinish=showJury;return;}completeLevel();}
  function completeLevel(){const level=LEVELS[state.levelIndex];state.completed=[...new Set([...state.completed,level.id])];state.score+=1200;state.currentLevel=null;save(false);mode="complete";setPlaying(false);showOnly(screens.complete);$("completeTitle").textContent=level.title;$("completeText").textContent=level.completion;$("completeStats").innerHTML=`<div><span>SBÍRKA</span><strong>${state.stones.length}</strong></div><div><span>SKÓRE</span><strong>${Math.round(state.score).toLocaleString("cs-CZ")}</strong></div><div><span>LOKALITY</span><strong>${state.completed.length}/5</strong></div>`;}
  function nextLevel(){if(state.levelIndex>=LEVELS.length-1){showJury();return;}state.levelIndex++;state.currentLevel=null;resumeSnapshot=null;save(false);showBrief(state.levelIndex);}

  function showJury(){state.currentLevel=null;mode="jury";save(false);setPlaying(false);showOnly(screens.jury);jurySelection.clear();renderJury();}
  function renderJury(){const list=$("juryList");list.innerHTML="";[...state.stones].sort((a,b)=>b.value-a.value).forEach((s)=>{const row=document.createElement("button");row.type="button";row.className="jury-item";row.innerHTML=`<span>◆</span><div><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.locality)} · ${s.weight.toFixed(2)} g · ${s.quality} · ${s.documented?"doložený původ":"bez dokumentace"}</small></div>`;row.addEventListener("click",()=>{if(jurySelection.has(s.id))jurySelection.delete(s.id);else if(jurySelection.size<3)jurySelection.add(s.id);else return toast("Vyber přesně tři kameny.","bad");row.classList.toggle("selected",jurySelection.has(s.id));$("juryCount").textContent=`${jurySelection.size} / 3`;$("juryConfirmButton").disabled=jurySelection.size!==3;});list.append(row);});$("juryCount").textContent="0 / 3";$("juryConfirmButton").disabled=true;}
  function finishGame(){if(jurySelection.size!==3)return;const selected=state.stones.filter(s=>jurySelection.has(s.id));const quality=selected.reduce((sum,s)=>sum+s.value+(s.documented?600:0)+(s.rarity==="hedgehog"?5000:s.rarity==="rare"?1800:0),0);const diversity=new Set(selected.map(s=>s.locality)).size*700;const final=Math.round(state.score+quality+diversity);let title="Výstavní účast",text="Sbírka byla přijata mezi vystavovatele.";if(final>=25000){title="Hlavní cena Zelené vlny";text="Porota ocenila vzácnost, pestrost a doložený původ sbírky. Besednický ježek se stal středem výstavy.";}else if(final>=17500){title="Uznání odborné poroty";text="Sbírka zaujala kvalitou a poctivě doloženými lokalitami.";}state.score=final;addRecord(final,title);storage.remove(SAVE_KEY);mode="result";showOnly(screens.result);$("resultTitle").textContent=title;$("resultScore").textContent=final.toLocaleString("cs-CZ");$("resultText").textContent=text;$("resultStats").innerHTML=`<div><span>KAMENY</span><strong>${state.stones.length}</strong></div><div><span>HMOTNOST</span><strong>${state.stones.reduce((s,x)=>s+x.weight,0).toFixed(1)} g</strong></div><div><span>LOKALITY</span><strong>${state.completed.length}/5</strong></div>`;audio.sfx("win");}

  function interactionLabel(n){if(!n)return["◉","ROZHLÉDNOUT"];if(n.kind==="npc")return["!","MLUVIT"];if(n.kind==="hotspot")return["⛏","KOPAT"];if(n.kind==="sample")return["?","PROZKOUMAT"];if(n.kind==="hole")return["↶","ZAHRABAT"];if(n.kind==="item")return[n.ref.type==="document"?"▤":"i","SEBRAT"];if(n.kind==="boss")return["✋","CHYTIT"];if(n.kind==="exit")return["→",n.ref.label.toUpperCase()];return["◉","ROZHLÉDNOUT"];}

  function findNearest(){nearest=null;let best=94;const check=(kind,ref,range=76)=>{if(!ref.active&&kind!=="exit")return;const d=Math.hypot(ref.x-player.x,ref.y-player.y);if(d<range&&d<best){best=d;nearest={kind,ref};}};
    world.npcs.forEach(n=>n.active&&check("npc",n,78));world.hotspots.forEach(h=>h.active&&h.revealed&&check(h.sample?"sample":"hotspot",h,82));world.items.forEach(i=>i.active&&check(i.type==="hole"?"hole":"item",i,i.type==="hole"?105:76));if(world.boss?.active&&world.boss.vulnerable)check("boss",world.boss,90);if(world.exit)check("exit",world.exit,90);
    const [icon,label]=interactionLabel(nearest);ui.actionIcon.textContent=icon;ui.actionLabel.textContent=nearest?label:(lookCooldown>0?Math.ceil(lookCooldown):"ROZHLÉDNOUT");ui.hint.classList.toggle("hidden",!nearest);if(nearest)ui.hint.textContent=label;
  }

  function performAction(){if(mode!=="playing"||actionCooldown>0)return;actionCooldown=.22;findNearest();if(!nearest){lookAround();return;}const {kind,ref}=nearest;if(kind==="npc")startDialogue(ref.dialogueKey,ref);if(kind==="hotspot")beginDig(ref);if(kind==="sample")inspectSample(ref);if(kind==="hole")buryHole(ref);if(kind==="item")collectItem(ref);if(kind==="boss")hitBoss();if(kind==="exit")useExit();}

  function suspiciousForPatrol(p){if(p.type==="ranger")return !world.runtime.permit||world.runtime.open>0;if(p.type==="police")return true;return false;}
  function insideCone(observer,vision,halfAngle){const dx=player.x-observer.x,dy=player.y-observer.y,d=Math.hypot(dx,dy);if(d>vision+player.r)return false;if(d<1)return true;return Math.abs(normalizeAngle(Math.atan2(dy,dx)-observer.angle))<=halfAngle;}
  function markDanger(source,rate,catchTime){dangerActive=true;dangerSource=source;state.heat=clamp(state.heat+rate*(1/60),0,100);dangerExposure+=1/60;if(dangerExposure>=catchTime)caught(source);}
  function caught(source){if(player.invulnerable>0)return;player.invulnerable=2;state.stats.caught++;state.heat=0;dangerExposure=0;screenShake=10;flash=.2;audio.sfx("bad");haptic([30,35,30]);const weak=[...state.stones].sort((a,b)=>a.value-b.value)[0];if(weak){state.stones=state.stones.filter(x=>x.id!==weak.id);toast(`${source}: ztratil jsi ${weak.name}`,"bad",1900);}else toast(`${source}: vrať se opatrněji`,"bad");player.x=world.id==="malse"?520:world.id==="besednice"?220:280;player.y=1060;save();}

  function updatePatrols(dt){for(const p of world.patrols){if(!p.active)continue;const target=p.points[p.pointIndex],dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy)||1;p.angle=Math.atan2(dy,dx);p.x+=dx/d*p.speed*dt;p.y+=dy/d*p.speed*dt;if(d<20)p.pointIndex=(p.pointIndex+1)%p.points.length;
      if((p.type==="tractor"||p.type==="car"||p.type==="bike")&&Math.hypot(p.x-player.x,p.y-player.y)<p.r+player.r)caught(p.type==="tractor"?"Traktor":"Doprava");
      p.seesPlayer=false;if(p.vision&&suspiciousForPatrol(p)&&insideCone(p,p.vision,p.halfAngle)){p.seesPlayer=true;dangerActive=true;dangerSource=p.type==="ranger"?"Lesní hlídka":"Hlídka";state.heat=clamp(state.heat+38*dt,0,100);dangerExposure+=dt;if(dangerExposure>=2.2)caught(dangerSource);}
    }}

  function updateBoss(dt){const b=world.boss;if(!b?.active)return;b.timer-=dt;b.seesPlayer=false;if(b.phase==="stalk"){const dx=player.x-b.x,dy=player.y-b.y,d=Math.hypot(dx,dy)||1;b.angle=Math.atan2(dy,dx);b.x+=dx/d*62*dt;b.y+=dy/d*62*dt;if(b.timer<=0){b.phase="windup";b.timer=.72;b.target={x:player.x,y:player.y};}}
    else if(b.phase==="windup"){if(b.timer<=0){b.phase="dash";b.timer=.62;audio.sfx("alert");}}
    else if(b.phase==="dash"){const dx=b.target.x-b.x,dy=b.target.y-b.y,d=Math.hypot(dx,dy)||1;b.angle=Math.atan2(dy,dx);b.x+=dx/d*b.speed*2.5*dt;b.y+=dy/d*b.speed*2.5*dt;particles.push({x:b.x,y:b.y,vx:rand(-10,10),vy:rand(-10,10),life:.4,color:"#986a4e",size:6});if(Math.hypot(b.x-player.x,b.y-player.y)<b.r+player.r)caught(b.character==="karel"?"Krystalový Karel":"Feták Franta");if(b.timer<=0||d<18){b.phase="stunned";b.timer=1.35;b.vulnerable=true;}}
    else if(b.phase==="stunned"){b.vulnerable=true;if(b.timer<=0){b.phase="stalk";b.timer=Math.max(.65,1.25-b.stage*.12);b.vulnerable=false;}}
    else if(b.phase==="recover"){if(b.timer<=0){b.phase="stalk";b.timer=1;}}
    if(b.character==="karel"&&b.phase!=="stunned"&&bossIntroProtection<=0&&insideCone(b,b.vision,b.halfAngle)){b.seesPlayer=true;dangerActive=true;dangerSource="Karlova svítilna";state.heat=clamp(state.heat+(54+b.stage*5)*dt,0,100);dangerExposure+=dt;if(dangerExposure>=Math.max(1.05,1.65-b.stage*.16))caught(dangerSource);}
    b.throwTimer-=dt;if(b.throwTimer<=0&&b.phase==="stalk"){b.throwTimer=Math.max(.55,1.25-b.stage*.17)+Math.random()*.4;const a=Math.atan2(player.y-b.y,player.x-b.x);world.hazards.push({x:b.x,y:b.y,vx:Math.cos(a)*160,vy:Math.sin(a)*160,life:2,r:10});}}

  function updateHazards(dt){for(const h of world.hazards){h.x+=h.vx*dt;h.y+=h.vy*dt;h.life-=dt;if(h.life>0&&Math.hypot(h.x-player.x,h.y-player.y)<h.r+player.r){h.life=0;state.heat=clamp(state.heat+18,0,100);screenShake=5;toast("Zásah hroudou","bad",650);}}world.hazards=world.hazards.filter(h=>h.life>0);}

  function blocked(x,y){
    for(const p of world.props){
      const solidRadius=p.type==="largePit"?Math.max(34,p.r*.72):p.type==="excavator"?58*(p.scale||1):["pine","tree","riversideTree"].includes(p.type)?18*(p.scale||1):0;
      if(solidRadius&&Math.hypot(x-p.x,y-p.y)<solidRadius+player.r)return true;
    }
    return false;
  }

  function update(dt){if(mode!=="playing"||!world)return;actionCooldown=Math.max(0,actionCooldown-dt);lookCooldown=Math.max(0,lookCooldown-dt);player.invulnerable=Math.max(0,player.invulnerable-dt);bossIntroProtection=Math.max(0,bossIntroProtection-dt);screenShake=Math.max(0,screenShake-dt*20);flash=Math.max(0,flash-dt*.9);state.comboTimer=Math.max(0,state.comboTimer-dt);if(state.comboTimer<=0)state.combo=1;
    dangerActive=false;dangerSource="";let ix=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0)+joystick.x;let iy=(keys.has("ArrowDown")||keys.has("KeyS")?1:0)-(keys.has("ArrowUp")||keys.has("KeyW")?1:0)+joystick.y;const len=Math.hypot(ix,iy);if(len>1){ix/=len;iy/=len;}const speed=195*(len>.82?1.22:1);const nx=clamp(player.x+ix*speed*dt,30,world.w-30),ny=clamp(player.y+iy*speed*dt,30,world.h-30);if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;if(len>.05){player.angle=Math.atan2(iy,ix);player.step+=dt*11;}
    for(const h of world.hotspots){if(h.revealed&&h.ttl>0&&h.ttl<90){h.ttl-=dt;if(h.ttl<=0)h.revealed=false;}}
    updatePatrols(dt);updateBoss(dt);updateHazards(dt);if(!dangerActive){dangerExposure=Math.max(0,dangerExposure-dt*2.8);state.heat=Math.max(0,state.heat-dt*5);}if(state.heat>=100)caught(dangerSource||"Hlídka");
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);findNearest();updateCamera();updateHUD();}

  function updateCamera(){if(!world)return;const visibleW=viewport.w/camera.zoom,visibleH=viewport.h/camera.zoom;camera.x=clamp(player.x-visibleW/2,0,Math.max(0,world.w-visibleW));camera.y=clamp(player.y-visibleH/2,0,Math.max(0,world.h-visibleH));}

  function burst(x,y,color,count=16){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=rand(35,115);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.35,.8),color,size:rand(2,6)});}}

  function roundRect(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function ellipse(g,x,y,rx,ry,rot=0){g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);g.fill();}

  function drawGround() { if(world.theme==="field")drawField();if(world.theme==="pine")drawPineGround();if(world.theme==="forest")drawForestGround();if(world.theme==="quarry")drawQuarry();if(world.theme==="city")drawCity(); }
  function drawField(){const g=ctx.createLinearGradient(0,0,0,world.h);g.addColorStop(0,"#4f6d3b");g.addColorStop(.15,"#79825a");g.addColorStop(.19,"#6c5136");g.addColorStop(1,"#3e2d21");ctx.fillStyle=g;ctx.fillRect(0,0,world.w,world.h);for(let y=160;y<world.h+80;y+=105){ctx.fillStyle=y%210===0?"#503a28":"#463224";roundRect(ctx,10,y,1780,61,30);ctx.fill();ctx.strokeStyle="rgba(190,145,91,.19)";ctx.lineWidth=2;for(let x=35;x<1770;x+=40){ctx.beginPath();ctx.moveTo(x,y+7);ctx.lineTo(x+23,y+52);ctx.stroke();}}for(let i=0;i<80;i++){ctx.fillStyle=i%2?"rgba(165,137,83,.18)":"rgba(46,35,27,.2)";ctx.fillRect((i*97)%world.w,145+(i*67)%1000,2+(i%3),7+(i%5));}}
  function drawPineGround(){const g=ctx.createLinearGradient(0,0,0,world.h);g.addColorStop(0,"#667552");g.addColorStop(.5,"#8f845f");g.addColorStop(1,"#6d6045");ctx.fillStyle=g;ctx.fillRect(0,0,world.w,world.h);for(let i=0;i<18;i++){ctx.fillStyle=i%2?"rgba(226,207,166,.28)":"rgba(202,177,127,.24)";ctx.beginPath();ctx.ellipse(150+(i*149)%1550,120+(i*193)%960,150+(i%4)*35,75+(i%3)*24,(i%5)*.16,0,Math.PI*2);ctx.fill();}ctx.strokeStyle="rgba(229,214,181,.72)";ctx.lineWidth=68;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(170,1090);ctx.bezierCurveTo(510,850,560,550,900,610);ctx.bezierCurveTo(1230,665,1400,350,1650,130);ctx.stroke();for(let i=0;i<260;i++){ctx.fillStyle=i%3?"rgba(82,68,45,.18)":"rgba(238,218,177,.2)";ctx.fillRect((i*97)%world.w,(i*67)%world.h,2+i%3,2+i%2);}}
  function drawForestGround(){const g=ctx.createLinearGradient(0,0,0,world.h);g.addColorStop(0,"#506043");g.addColorStop(1,"#35432e");ctx.fillStyle=g;ctx.fillRect(0,0,world.w,world.h);for(let i=0;i<250;i++){ctx.fillStyle=i%2?"rgba(117,98,65,.18)":"rgba(32,57,38,.18)";ctx.beginPath();ctx.arc((i*113)%world.w,(i*71)%world.h,2+i%7,0,Math.PI*2);ctx.fill();}ctx.strokeStyle="#846d4d";ctx.lineWidth=104;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(150,1100);ctx.bezierCurveTo(500,900,520,580,890,620);ctx.bezierCurveTo(1250,660,1330,330,1660,130);ctx.stroke();ctx.strokeStyle="rgba(224,203,161,.62)";ctx.lineWidth=62;ctx.stroke();}
  function drawQuarry(){const g=ctx.createLinearGradient(0,0,0,world.h);g.addColorStop(0,"#36463b");g.addColorStop(.17,"#665943");g.addColorStop(1,"#423429");ctx.fillStyle=g;ctx.fillRect(0,0,world.w,world.h);for(let i=0;i<18;i++){ctx.fillStyle=i%2?"rgba(160,128,85,.2)":"rgba(95,71,50,.28)";ctx.beginPath();ctx.ellipse(140+(i*151)%1520,150+(i*191)%880,155+(i%4)*40,65+(i%3)*20,(i%5)*.22,0,Math.PI*2);ctx.fill();}for(let i=0;i<170;i++){ctx.fillStyle=i%3?"rgba(205,162,106,.12)":"rgba(34,26,21,.22)";ctx.fillRect((i*139)%world.w,(i*83)%world.h,3+i%4,2+i%3);}}
  function drawCity(){ctx.fillStyle="#5d6863";ctx.fillRect(0,0,world.w,world.h);const river=ctx.createLinearGradient(0,0,430,0);river.addColorStop(0,"#1f5868");river.addColorStop(1,"#428ba0");ctx.fillStyle=river;ctx.fillRect(0,0,420,world.h);for(let y=0;y<world.h;y+=34){ctx.fillStyle=y%68?"rgba(255,255,255,.05)":"rgba(183,224,230,.09)";ctx.fillRect(0,y,420,12);}ctx.fillStyle="#77776f";ctx.fillRect(420,0,120,world.h);ctx.fillStyle="#b8b4a7";ctx.fillRect(540,0,330,world.h);ctx.fillStyle="#404348";ctx.fillRect(870,0,220,world.h);ctx.fillStyle="#8f9087";ctx.fillRect(1090,0,710,world.h);ctx.strokeStyle="#eadfb8";ctx.setLineDash([28,25]);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(980,0);ctx.lineTo(980,world.h);ctx.stroke();ctx.setLineDash([]);}

  function drawProp(p){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);ctx.scale(p.scale||1,p.scale||1);
    if(p.type==="hedgerow"){ctx.fillStyle="rgba(0,0,0,.18)";ellipse(ctx,0,20,p.r,13);ctx.fillStyle="#294a32";for(const q of [[-24,0,28],[0,-12,33],[24,2,29]]){ctx.beginPath();ctx.arc(q[0],q[1],q[2],0,Math.PI*2);ctx.fill();}}
    else if(p.type==="largePit"){ctx.fillStyle="#8c6843";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(Math.cos(i*.8)*(p.r+10),Math.sin(i*.8)*(p.r*.48+8),16+i%3*5,0,Math.PI*2);ctx.fill();}ctx.fillStyle="#17120e";ctx.beginPath();ctx.ellipse(0,0,p.r,p.r*.54,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#b38a58";ctx.lineWidth=6;ctx.stroke();}
    else if(p.type==="pine"||p.type==="tree"||p.type==="riversideTree"){ctx.fillStyle="rgba(0,0,0,.22)";ellipse(ctx,0,25,31,11);ctx.strokeStyle=p.type==="pine"?"#7a4d2d":"#67472f";ctx.lineWidth=p.type==="pine"?8:12;ctx.beginPath();ctx.moveTo(0,25);ctx.lineTo(rand(-3,3),-46);ctx.stroke();ctx.fillStyle=p.type==="pine"?"#2b5d3b":"#477445";if(p.type==="pine"){for(const q of [[0,-68,22],[0,-48,29],[0,-27,34]]){ctx.beginPath();ctx.moveTo(0,q[1]-q[2]);ctx.lineTo(-q[2],q[1]+q[2]*.6);ctx.lineTo(q[2],q[1]+q[2]*.6);ctx.closePath();ctx.fill();}}else{for(const q of [[-18,-39,27],[15,-43,29],[0,-65,31],[0,-20,34]]){ctx.beginPath();ctx.arc(q[0],q[1],q[2],0,Math.PI*2);ctx.fill();}}}
    else if(p.type==="sandMound"||p.type==="earthBank"){ctx.fillStyle="rgba(0,0,0,.15)";ellipse(ctx,0,12,p.r*1.08,p.r*.38);ctx.fillStyle=p.type==="sandMound"?"#c7ac78":"#8f6b48";ctx.beginPath();ctx.moveTo(-p.r,10);ctx.quadraticCurveTo(-p.r*.35,-p.r*.55,0,-p.r*.34);ctx.quadraticCurveTo(p.r*.48,-p.r*.62,p.r,10);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(255,255,255,.1)";ctx.lineWidth=2;ctx.stroke();}
    else if(p.type==="fallenPine"){ctx.fillStyle="rgba(0,0,0,.18)";ellipse(ctx,0,10,45,9);ctx.strokeStyle="#75482c";ctx.lineWidth=9;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-45,0);ctx.lineTo(45,0);ctx.stroke();for(let x=-30;x<=30;x+=15){ctx.strokeStyle="#315c39";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+rand(-8,8),-18);ctx.stroke();}}
    else if(p.type==="stump"){ctx.fillStyle="#67472f";ctx.beginPath();ctx.ellipse(0,0,17,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#bd9562";ctx.beginPath();ctx.ellipse(0,-4,14,7,0,0,Math.PI*2);ctx.fill();}
    else if(p.type==="fern"){ctx.strokeStyle="#347044";ctx.lineWidth=3;for(const a of [-.9,-.5,-.15,.2,.55,.9]){ctx.beginPath();ctx.moveTo(0,14);ctx.quadraticCurveTo(a*11,-2,a*18,-25);ctx.stroke();}}
    else if(p.type==="trackMarks"){ctx.strokeStyle="rgba(46,34,27,.5)";ctx.lineWidth=7;ctx.setLineDash([12,7]);ctx.beginPath();ctx.moveTo(-50,-14);ctx.lineTo(50,-14);ctx.moveTo(-50,14);ctx.lineTo(50,14);ctx.stroke();ctx.setLineDash([]);}
    else if(p.type==="excavator"){drawExcavator();}
    else if(p.type==="lamp"){ctx.strokeStyle="#414a4b";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(0,-53);ctx.stroke();ctx.fillStyle="#ffe1a0";ctx.beginPath();ctx.arc(0,-56,8,0,Math.PI*2);ctx.fill();}
    else if(p.type==="bridge"){ctx.fillStyle="#53727c";ctx.beginPath();ctx.ellipse(0,0,110,28,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#b8d2d5";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,20,100,Math.PI,0);ctx.stroke();}
    else if(p.type==="slavie"){drawSlavie();}
    ctx.restore();}

  function drawExcavator(){ctx.fillStyle="rgba(0,0,0,.23)";ellipse(ctx,0,31,64,16);ctx.fillStyle="#3b3731";ctx.beginPath();ctx.ellipse(-15,19,47,14,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#77716a";ctx.lineWidth=4;ctx.setLineDash([9,5]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#d3a33e";ctx.beginPath();ctx.moveTo(-32,10);ctx.quadraticCurveTo(-22,-30,18,-30);ctx.quadraticCurveTo(36,-10,28,13);ctx.closePath();ctx.fill();ctx.fillStyle="#405c62";ctx.beginPath();ctx.moveTo(-8,-27);ctx.lineTo(19,-25);ctx.lineTo(22,-3);ctx.lineTo(-4,-4);ctx.closePath();ctx.fill();ctx.strokeStyle="#d3a33e";ctx.lineWidth=10;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(20,-12);ctx.lineTo(58,-52);ctx.lineTo(88,-26);ctx.stroke();ctx.fillStyle="#80613b";ctx.beginPath();ctx.moveTo(82,-31);ctx.lineTo(106,-20);ctx.lineTo(93,2);ctx.lineTo(72,-7);ctx.closePath();ctx.fill();}
  function drawSlavie(){ctx.fillStyle="rgba(0,0,0,.2)";ellipse(ctx,0,70,175,24);ctx.fillStyle="#e6e5df";ctx.beginPath();ctx.moveTo(-175,45);ctx.lineTo(-175,-85);ctx.lineTo(-35,-100);ctx.lineTo(-35,45);ctx.closePath();ctx.fill();ctx.fillStyle="#d7d9d4";ctx.beginPath();ctx.moveTo(-35,45);ctx.lineTo(-35,-72);ctx.lineTo(110,-72);ctx.lineTo(168,-35);ctx.lineTo(168,45);ctx.closePath();ctx.fill();ctx.fillStyle="#f2f1eb";ctx.beginPath();ctx.moveTo(35,-72);ctx.lineTo(105,-122);ctx.lineTo(168,-72);ctx.closePath();ctx.fill();ctx.strokeStyle="#b1b6b2";ctx.lineWidth=3;for(let y=-55;y<28;y+=38){ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(165,y);ctx.stroke();}ctx.fillStyle="#425d66";for(let y=-52;y<20;y+=35)for(let x=50;x<=148;x+=32){roundRect(ctx,x,y,16,24,4);ctx.fill();}const glass=ctx.createLinearGradient(-175,0,-35,0);glass.addColorStop(0,"rgba(117,157,164,.48)");glass.addColorStop(1,"rgba(201,221,218,.6)");ctx.fillStyle=glass;ctx.beginPath();ctx.moveTo(-165,42);ctx.lineTo(-165,-15);ctx.lineTo(-45,-32);ctx.lineTo(-45,42);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(255,255,255,.45)";ctx.lineWidth=2;for(let x=-150;x<-50;x+=25){ctx.beginPath();ctx.moveTo(x,39);ctx.lineTo(x,-22);ctx.stroke();}ctx.fillStyle="#2e6546";roundRect(ctx,25,-105,105,17,5);ctx.fill();ctx.fillStyle="#eff8f1";ctx.font="900 9px sans-serif";ctx.textAlign="center";ctx.fillText("NA ZELENÉ VLNĚ",77,-94);}

  function drawCharacter(g,c,x,y,angle=0,walk=0,portrait=false){g.save();g.translate(x,y);if(!portrait)g.rotate(angle+Math.PI/2);const scale=c.body||1;g.scale(scale,scale);const bob=Math.abs(Math.sin(walk))*1.5,leg=Math.sin(walk)*4.5,arm=Math.sin(walk)*5;g.translate(0,-bob);g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(0,17,20,8,0,0,Math.PI*2);g.fill();g.strokeStyle=c.pants;g.lineWidth=8;g.lineCap="round";g.beginPath();g.moveTo(-5,0);g.lineTo(-8+leg,22);g.moveTo(5,0);g.lineTo(8-leg,22);g.stroke();g.fillStyle=c.coat;roundRect(g,-16,-28,32,35,10);g.fill();g.fillStyle=c.trim;roundRect(g,-12,-24,24,21,7);g.fill();g.strokeStyle=c.trim;g.lineWidth=5;g.beginPath();g.moveTo(-13,-18);g.lineTo(-18-arm,-2);g.moveTo(13,-18);g.lineTo(18+arm,-2);g.stroke();g.fillStyle=c.skin;g.beginPath();g.arc(-18-arm,-2,3,0,Math.PI*2);g.arc(18+arm,-2,3,0,Math.PI*2);g.fill();g.fillStyle=c.skin;g.fillRect(-3,-31,6,5);g.beginPath();g.arc(0,-41,11.5,0,Math.PI*2);g.fill();g.fillStyle=c.hair;g.beginPath();g.arc(0,-45,11.5,Math.PI,0);g.fill();if(c.hat){g.fillStyle=c.hat;roundRect(g,-13,-52,26,8,4);g.fill();g.fillRect(-8,-55,16,4);}g.fillStyle="#fff";g.beginPath();g.arc(-4,-41,1.7,0,Math.PI*2);g.arc(4,-41,1.7,0,Math.PI*2);g.fill();g.fillStyle="#191919";g.beginPath();g.arc(-4,-41,.75,0,Math.PI*2);g.arc(4,-41,.75,0,Math.PI*2);g.fill();if(c.accessory==="mustache"){g.fillStyle="#5b3e2b";g.beginPath();g.ellipse(-3,-35,4,1.8,-.2,0,Math.PI*2);g.ellipse(3,-35,4,1.8,.2,0,Math.PI*2);g.fill();}if(c.accessory==="beard"){g.fillStyle="#49382d";g.beginPath();g.arc(0,-37,8,0,Math.PI);g.fill();}if(c.accessory==="scarf"){g.strokeStyle="#d0a64f";g.lineWidth=5;g.beginPath();g.moveTo(-8,-30);g.lineTo(8,-30);g.lineTo(11,-13);g.stroke();}if(c.accessory==="clipboard"){g.fillStyle="#d6c49a";roundRect(g,12,-17,11,16,2);g.fill();}if(c.accessory==="badge"){g.fillStyle="#d9d7a2";g.beginPath();g.arc(7,-18,3,0,Math.PI*2);g.fill();}if(c.accessory==="backpack"){g.fillStyle="#684a30";roundRect(g,-10,-23,20,20,5);g.fill();g.strokeStyle="#8b633d";g.lineWidth=4;g.beginPath();g.moveTo(14,-18);g.lineTo(23,18);g.stroke();}if(c.accessory==="flashlight"){g.strokeStyle="#9b7442";g.lineWidth=5;g.beginPath();g.moveTo(15,-15);g.lineTo(27,4);g.stroke();}if(c.accessory==="documents"){g.fillStyle="#d8cda8";roundRect(g,13,-16,11,15,2);g.fill();}g.restore();}

  function drawEntityList(){const list=[];world.props.forEach(o=>list.push({y:o.y,kind:"prop",o}));world.npcs.filter(n=>n.active).forEach(o=>list.push({y:o.y,kind:"npc",o}));world.hotspots.filter(h=>h.active&&h.revealed).forEach(o=>list.push({y:o.y,kind:"hotspot",o}));world.items.filter(i=>i.active).forEach(o=>list.push({y:o.y,kind:"item",o}));world.patrols.filter(p=>p.active).forEach(o=>list.push({y:o.y,kind:"patrol",o}));if(world.boss?.active)list.push({y:world.boss.y,kind:"boss",o:world.boss});list.sort((a,b)=>a.y-b.y);for(const d of list){if(d.kind==="prop")drawProp(d.o);if(d.kind==="npc")drawCharacter(ctx,CHARACTERS[d.o.character],d.o.x,d.o.y,-Math.PI/2,performance.now()*.002);if(d.kind==="hotspot")drawHotspot(d.o);if(d.kind==="item")drawItem(d.o);if(d.kind==="patrol")drawPatrol(d.o);if(d.kind==="boss")drawBoss(d.o);}}
  function drawHotspot(h){ctx.save();ctx.translate(h.x,h.y);const pulse=1+Math.sin(performance.now()*.006+h.x)*.08;ctx.scale(pulse,pulse);ctx.strokeStyle=h.special?"#e6c46f":"#77d19a";ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(0,0,h.r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=h.special?"rgba(230,196,111,.13)":"rgba(119,209,154,.1)";ctx.beginPath();ctx.arc(0,0,h.r-5,0,Math.PI*2);ctx.fill();ctx.restore();}
  function drawItem(i){ctx.save();ctx.translate(i.x,i.y);if(i.type==="clue"||i.type==="document"){ctx.fillStyle=i.type==="clue"?"#70b6e6":"#d6c89e";ctx.beginPath();ctx.moveTo(-12,-16);ctx.quadraticCurveTo(0,-20,12,-14);ctx.lineTo(10,17);ctx.quadraticCurveTo(0,13,-11,17);ctx.closePath();ctx.fill();ctx.fillStyle="rgba(255,255,255,.6)";ctx.fillRect(-6,-8,12,2);ctx.fillRect(-6,-2,10,2);}else if(i.type==="hole"){ctx.rotate(i.angle||0);ctx.fillStyle="#8a6846";for(let k=0;k<8;k++){ctx.beginPath();ctx.arc(Math.cos(k*.8)*48,Math.sin(k*.8)*24,12+k%3*4,0,Math.PI*2);ctx.fill();}ctx.fillStyle="#17120e";ctx.beginPath();ctx.ellipse(0,0,43,23,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#ae8555";ctx.lineWidth=5;ctx.stroke();ctx.fillStyle="#d3aa70";ctx.font="900 16px sans-serif";ctx.textAlign="center";ctx.fillText("↶",0,6);}ctx.restore();}
  function drawPatrol(p){if(p.vision)drawVisionCone(p,p.vision,p.halfAngle,p.seesPlayer);if(p.type==="tractor"){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle="rgba(0,0,0,.25)";ellipse(ctx,0,23,48,16);ctx.fillStyle="#b64c2d";ctx.beginPath();ctx.moveTo(-46,14);ctx.quadraticCurveTo(-48,-18,-16,-22);ctx.lineTo(24,-19);ctx.quadraticCurveTo(43,-8,39,15);ctx.closePath();ctx.fill();ctx.fillStyle="#d2673f";roundRect(ctx,-40,-18,28,14,5);ctx.fill();ctx.fillStyle="#355968";ctx.beginPath();ctx.moveTo(-5,-22);ctx.lineTo(21,-21);ctx.lineTo(27,2);ctx.lineTo(-4,1);ctx.closePath();ctx.fill();ctx.fillStyle="#232323";ctx.beginPath();ctx.arc(-27,21,16,0,Math.PI*2);ctx.arc(26,18,11,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#6f6f6f";ctx.lineWidth=3;ctx.beginPath();ctx.arc(-27,21,8,0,Math.PI*2);ctx.arc(26,18,5,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#f0d89a";ctx.beginPath();ctx.arc(37,-2,5,0,Math.PI*2);ctx.fill();ctx.restore();return;}if(p.type==="car"){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle="#8f4842";ctx.beginPath();ctx.moveTo(-28,10);ctx.quadraticCurveTo(-30,-12,-8,-17);ctx.lineTo(15,-15);ctx.quadraticCurveTo(30,-5,28,12);ctx.closePath();ctx.fill();ctx.fillStyle="#30474f";roundRect(ctx,-8,-17,22,12,5);ctx.fill();ctx.restore();return;}if(p.type==="bike"){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.strokeStyle="#263b42";ctx.lineWidth=3;ctx.beginPath();ctx.arc(-10,9,8,0,Math.PI*2);ctx.arc(10,9,8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-10,9);ctx.lineTo(0,-3);ctx.lineTo(10,9);ctx.moveTo(0,-3);ctx.lineTo(0,-15);ctx.stroke();ctx.fillStyle="#cb956c";ctx.beginPath();ctx.arc(0,-11,7,0,Math.PI*2);ctx.fill();ctx.restore();return;}drawCharacter(ctx,CHARACTERS[p.character||"police"],p.x,p.y,p.angle,performance.now()*.003);}
  function drawVisionCone(o,vision,halfAngle,active){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.angle);const gr=ctx.createRadialGradient(0,0,8,0,0,vision);gr.addColorStop(0,active?"rgba(255,226,143,.5)":"rgba(255,226,143,.22)");gr.addColorStop(1,active?"rgba(227,75,59,.04)":"rgba(255,226,143,0)");ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,vision,-halfAngle,halfAngle);ctx.closePath();ctx.fill();ctx.strokeStyle=active?"rgba(232,86,69,.85)":"rgba(255,226,143,.22)";ctx.lineWidth=active?3:1.5;ctx.stroke();ctx.restore();}
  function drawBoss(b){if(b.character==="karel"&&b.phase!=="stunned")drawVisionCone(b,b.vision,b.halfAngle,b.seesPlayer);ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle=b.stage>=3?"rgba(224,74,58,.18)":"rgba(205,127,85,.12)";ctx.beginPath();ctx.arc(0,-10,39+b.stage*3,0,Math.PI*2);ctx.fill();ctx.restore();drawCharacter(ctx,CHARACTERS[b.character],b.x,b.y,b.angle,performance.now()*.005);ctx.save();ctx.translate(b.x,b.y-82);ctx.font="900 9px sans-serif";ctx.textAlign="center";ctx.fillStyle="#f4dfd4";ctx.fillText(b.character==="karel"?"KAREL":"FRANTA",0,0);ctx.restore();}
  function drawPlayer(){ctx.save();ctx.globalAlpha=player.invulnerable>0&&Math.floor(player.invulnerable*10)%2===0?.42:1;drawCharacter(ctx,CHARACTERS.player,player.x,player.y,player.angle,player.step);ctx.restore();}

  function drawExit(){if(!world.exit)return;ctx.save();ctx.translate(world.exit.x,world.exit.y);const pulse=1+Math.sin(performance.now()*.004)*.08;ctx.scale(pulse,pulse);ctx.strokeStyle="#72d497";ctx.lineWidth=8;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.stroke();ctx.fillStyle="rgba(114,212,151,.12)";ctx.fill();ctx.fillStyle="#d9f1df";ctx.font="900 13px sans-serif";ctx.textAlign="center";ctx.fillText("→",0,5);ctx.restore();}
  function drawHazards(){for(const h of world.hazards){ctx.fillStyle="#8e6848";ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,Math.PI*2);ctx.fill();}for(const p of particles){ctx.globalAlpha=clamp(p.life*1.8,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}}
  function drawNightOverlay(){
    if(world.theme!=="quarry")return;
    const visibleW=viewport.w/camera.zoom,visibleH=viewport.h/camera.zoom;
    const radius=300/camera.zoom;
    const g=ctx.createRadialGradient(player.x,player.y,48/camera.zoom,player.x,player.y,radius);
    g.addColorStop(0,"rgba(2,8,6,0)");g.addColorStop(.54,"rgba(2,8,6,.12)");g.addColorStop(1,"rgba(2,8,6,.72)");
    ctx.fillStyle=g;ctx.fillRect(camera.x,camera.y,visibleW,visibleH);
  }

  function render(){ctx.setTransform(viewport.dpr,0,0,viewport.dpr,0,0);ctx.fillStyle="#08110c";ctx.fillRect(0,0,viewport.w,viewport.h);if(world){const sx=screenShake?rand(-screenShake,screenShake):0,sy=screenShake?rand(-screenShake,screenShake):0;ctx.save();ctx.translate(sx,sy);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-camera.x,-camera.y);drawGround();drawExit();drawEntityList();drawPlayer();drawHazards();drawNightOverlay();ctx.restore();const vignette=ctx.createRadialGradient(viewport.w/2,viewport.h/2,Math.min(viewport.w,viewport.h)*.25,viewport.w/2,viewport.h/2,Math.max(viewport.w,viewport.h)*.72);vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.31)");ctx.fillStyle=vignette;ctx.fillRect(0,0,viewport.w,viewport.h);if(state.heat>65){ctx.strokeStyle=`rgba(220,72,61,${(state.heat-65)/85})`;ctx.lineWidth=16;ctx.strokeRect(0,0,viewport.w,viewport.h);}if(flash>0){ctx.fillStyle=`rgba(242,214,148,${flash})`;ctx.fillRect(0,0,viewport.w,viewport.h);}}requestAnimationFrame(loop);}
  function loop(now){const dt=Math.min(.04,(now-last)/1000||.016);last=now;if(mode==="dig"){digPhase+=dt*1.15*digDirection;if(digPhase>=1){digPhase=1;digDirection=-1;}if(digPhase<=0){digPhase=0;digDirection=1;}$("digMarker").style.left=`calc(${digPhase*100}% - 5px)`;}update(dt);render();}

  function pauseGame(){if(mode!=="playing")return;mode="pause";audio.pause();setPlaying(false);showOnly(screens.pause);}
  function resumeGame(){if(mode!=="pause")return;mode="playing";audio.resume();showOnly(null);setPlaying(true);last=performance.now();}
  function saveAndMenu(){save();audio.pause();world=null;mode="menu";setPlaying(false);showOnly(screens.title);refreshContinue();}
  function showRecords(){const rows=records();$("recordsList").innerHTML=rows.length?rows.map((r,i)=>`<li><b>${i+1}.</b><div><strong>${escapeHtml(r.title)}</strong><small>${new Date(r.date).toLocaleDateString("cs-CZ")} · ${r.stones} kamenů</small></div><strong>${Number(r.score).toLocaleString("cs-CZ")}</strong></li>`).join(""):"<li>Dosud nebyl uložen žádný výsledek.</li>";showOnly(screens.records);}

  function lockGestures(){const prevent=(e)=>e.preventDefault();document.addEventListener("gesturestart",prevent,{passive:false});document.addEventListener("gesturechange",prevent,{passive:false});document.addEventListener("touchmove",e=>{if(e.touches?.length>1)e.preventDefault();},{passive:false});let lastTouch=0;document.addEventListener("touchend",e=>{const now=Date.now();if(now-lastTouch<280)e.preventDefault();lastTouch=now;},{passive:false});}

  function setupInput(){addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==="Space"&&!e.repeat)performAction();if(e.code==="Escape"||e.code==="KeyP"){if(mode==="playing")pauseGame();else if(mode==="pause")resumeGame();}});addEventListener("keyup",e=>keys.delete(e.code));
    const joy=$("joystick"),knob=$("joystickKnob");let pointer=null;const move=(e)=>{const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.32,len=Math.hypot(dx,dy)||1,k=Math.min(1,max/len),x=dx*k,y=dy*k;joystick.x=x/max;joystick.y=y/max;knob.style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`;};joy.addEventListener("pointerdown",e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);move(e);});joy.addEventListener("pointermove",e=>{if(e.pointerId===pointer)move(e);});const end=e=>{if(e.pointerId!==pointer)return;pointer=null;joystick.x=joystick.y=0;knob.style.transform="translate(-50%,-50%)";};joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end);$("actionButton").addEventListener("pointerdown",e=>{e.preventDefault();$("actionButton").classList.add("active");haptic(8);performAction();});["pointerup","pointercancel"].forEach(ev=>$("actionButton").addEventListener(ev,()=>$("actionButton").classList.remove("active")));}

  function bindUI(){
    $("newGameButton").addEventListener("click",newGame);$("continueButton").addEventListener("click",continueGame);$("startLevelButton").addEventListener("click",startLevel);$("dialogContinueButton").addEventListener("click",()=>{const finish=dialog?.onFinish;continueDialog();if(!dialog&&finish)finish();});$("digButton").addEventListener("click",digTap);$("realButton").addEventListener("click",()=>answerSample(true));$("glassButton").addEventListener("click",()=>answerSample(false));$("theftContinueButton").addEventListener("click",()=>startBoss("karel"));$("nextLevelButton").addEventListener("click",nextLevel);$("juryConfirmButton").addEventListener("click",finishGame);$("playAgainButton").addEventListener("click",()=>{state=freshState();mode="menu";showOnly(screens.title);refreshContinue();});
    $("pauseButton").addEventListener("click",pauseGame);$("resumeButton").addEventListener("click",resumeGame);$("saveMenuButton").addEventListener("click",saveAndMenu);$("soundButton").addEventListener("click",()=>{$("soundButton").textContent=audio.toggle()?"♫":"×";});$("helpButton").addEventListener("click",()=>showOnly(screens.help));$("closeHelpButton").addEventListener("click",()=>showOnly(screens.title));$("recordsButton").addEventListener("click",showRecords);$("closeRecordsButton").addEventListener("click",()=>showOnly(screens.title));
  }

  function boot(){if(!ctx)throw new Error("Canvas 2D není dostupný");resize();lockGestures();setupInput();bindUI();refreshContinue();addEventListener("resize",()=>requestAnimationFrame(resize));addEventListener("orientationchange",()=>setTimeout(resize,120));visualViewport?.addEventListener("resize",()=>requestAnimationFrame(resize));document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="playing")pauseGame();});
    if(location.protocol==="about:"||new URLSearchParams(location.search).has("test"))window.__LOVEC_TEST__={
      startLevel(i=0){state=freshState();state.levelIndex=clamp(i,0,4);generateLevel(state.levelIndex);mode="playing";showOnly(null);setPlaying(true);return snapshot();},
      completeCurrent(){const r=world.runtime;if(world.id==="chlum"){r.permit=true;r.found=4;}if(world.id==="locenice"){r.briefed=true;r.inspected=6;r.correct=6;r.realFound=3;}if(world.id==="nesmen"){r.permit=true;r.dug=3;r.buried=3;r.open=0;}if(world.id==="besednice"){r.clues=3;r.hedgehogDug=true;r.bossDefeated=true;}if(world.id==="malse"){r.documents=4;r.bossDefeated=true;}updateHUD();return snapshot();},
      teleport(type,index=0){let ref=null;if(type==="npc")ref=world.npcs.filter(x=>x.active)[index];if(type==="hotspot"){ref=world.hotspots.filter(x=>x.active)[index];if(ref)ref.revealed=true;}if(type==="hole")ref=world.items.filter(x=>x.active&&x.type==="hole")[index];if(type==="clue"||type==="document")ref=world.items.filter(x=>x.active&&x.type==type)[index];if(type==="exit")ref=world.exit;if(type==="boss")ref=world.boss;if(ref){player.x=ref.x;player.y=ref.y+42;findNearest();updateCamera();}return snapshot();},
      action(){actionCooldown=0;performAction();return snapshot();},
      continueDialog(){continueDialog();return snapshot();},
      perfectDig(){digPhase=.5;digTap();return {mode,digSuccess};},
      answer(real){answerSample(real);return snapshot();},
      continueTheft(){startBoss("karel");return snapshot();},
      spawnBoss(c="karel"){startBoss(c);return snapshot();},
      stunBoss(){if(world.boss){world.boss.phase="stunned";world.boss.vulnerable=true;world.boss.timer=9;player.x=world.boss.x;player.y=world.boss.y+50;findNearest();}return snapshot();},
      hitBoss(){actionCooldown=0;hitBoss();return snapshot();},
      setPlayer(x,y){player.x=x;player.y=y;return snapshot();},
      setBoss(x,y,a=0){if(world.boss){world.boss.x=x;world.boss.y=y;world.boss.angle=a;world.boss.speed=0;world.boss.target={x,y};}return snapshot();},
      freezeBossCone(x,y,a=0){if(world.boss){world.boss.x=x;world.boss.y=y;world.boss.angle=a;world.boss.phase="windup";world.boss.timer=99;world.boss.speed=0;bossIntroProtection=0;}return snapshot();},
      setRuntime(data){Object.assign(world.runtime,data);updateHUD();return snapshot();},
      seedStones(){while(state.stones.length<6)state.stones.push(stone(LEVELS[state.stones.length%5].location,state.stones.length===0?"hedgehog":state.stones.length<3?"rare":"good",true));return snapshot();},
      saveNow(){save();return snapshot();},
      restoreSaved(){
        const oldWorld=world,oldState=state,oldResume=resumeSnapshot,oldMode=mode;
        if(!load()){world=oldWorld;state=oldState;resumeSnapshot=oldResume;mode=oldMode;return snapshot();}
        generateLevel(state.levelIndex);
        restoreLevel(resumeSnapshot);
        mode="playing";showOnly(null);setPlaying(true);resumeSnapshot=null;return snapshot();
      },
      showJury(){showJury();return snapshot();},snapshot
    };
    requestAnimationFrame(loop);
  }
  function snapshot(){return{mode,level:world?.id,objective:world?objective():null,zoom:camera.zoom,heat:state.heat,stones:state.stones.length,completed:state.completed.length,player:player?{x:+player.x.toFixed(2),y:+player.y.toFixed(2)}:null,runtime:world?JSON.parse(JSON.stringify(world.runtime)):null,boss:world?.boss?{active:world.boss.active,phase:world.boss.phase,hits:world.boss.hits}:null};}

  try{boot();}catch(error){console.error(error);document.body.innerHTML=`<div style="padding:24px;color:white;background:#07100b;min-height:100vh;font-family:sans-serif"><h1>Hru se nepodařilo spustit</h1><p>${escapeHtml(error.message)}</p></div>`;}
})();
