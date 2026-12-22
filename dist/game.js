(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  const cabinet = $('#cabinet');
  const soundtrack = $('#soundtrack');
  const TAU = Math.PI * 2;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, amount) => a + (b - a) * amount;
  const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const hash = (n) => {
    const value = Math.sin(n * 127.1 + 31.7) * 43758.5453;
    return value - Math.floor(value);
  };

  const palettes = {
    emerald: ['#020d0a', '#051a12', '#4aff9c', '#ffa35b', '#f4ffe4', '#136545'],
    neon: ['#09051c', '#100d29', '#39defc', '#ff4fce', '#fff0af', '#4f3279'],
    negative: ['#eeeade', '#d8dfdf', '#153049', '#b3234c', '#34137a', '#829aa7'],
    lunar: ['#080412', '#1b1024', '#d0b1ff', '#ff564c', '#fff1d3', '#653852'],
    storm: ['#030d1c', '#071c2a', '#48cdda', '#ffbc5b', '#f1feff', '#25566c'],
    desert: ['#180b15', '#24191a', '#f4c778', '#ff6066', '#fff2d6', '#865a45']
  };

  const alchemies = [
    { id: 'emerald', name: 'EMERALD BADLANDS', desc: 'BALANCED ARMOUR / PRECISION', fire: .31, shell: 86, gravity: 10, damage: 1, armour: 1, enemy: 1, blast: 7 },
    { id: 'neon', name: 'NEON SIEGE', desc: 'RAPID FIRE / FRAGILE ARMOUR', fire: .13, shell: 108, gravity: 11, damage: .72, armour: .72, enemy: 1.12, blast: 5 },
    { id: 'negative', name: 'NEGATIVE EXPOSURE', desc: 'SLOW HOSTILES / RADAR JAMMED', fire: .36, shell: 82, gravity: 10, damage: .9, armour: 1, enemy: .58, blast: 7, jammed: true },
    { id: 'lunar', name: 'LUNAR ARTILLERY', desc: 'LOW GRAVITY / LONG BLAST', fire: .43, shell: 68, gravity: 3.2, damage: 1.12, armour: 1, enemy: .88, blast: 12 },
    { id: 'storm', name: 'STATIC FRONT', desc: 'CHAIN DAMAGE / POOR VISIBILITY', fire: .34, shell: 88, gravity: 10, damage: .84, armour: .9, enemy: 1.04, blast: 7, chain: 2 },
    { id: 'desert', name: 'GOLD & GUNFIRE', desc: 'HEAVY SPLASH / LONG RELOAD', fire: .68, shell: 72, gravity: 9, damage: 2, armour: 1.15, enemy: 1, blast: 21 }
  ];

  const enemyTypes = {
    tank: { name: 'BATTLE TANK', hp: 2, speed: 6.4, range: 72, cool: 2.8, points: 160, height: 6, damage: 12 },
    scout: { name: 'FLANK SCOUT', hp: 1, speed: 14.5, range: 54, cool: 2.2, points: 230, height: 4, damage: 8 },
    missile: { name: 'MISSILE CARRIER', hp: 2, speed: 4.5, range: 132, cool: 4.7, points: 360, height: 7, damage: 20 },
    heavy: { name: 'HEAVY ARMOUR', hp: 5, speed: 3.3, range: 68, cool: 3.7, points: 520, height: 8, damage: 18 },
    saucer: { name: 'ATTACK SAUCER', hp: 2, speed: 12, range: 95, cool: 3.2, points: 440, height: 14, damage: 14 }
  };

  const wingsuitBiomes = [
    { id: 'mountains', name: 'ALPINE TEETH', strap: 'THREAD THE SUMMITS', sky: '#06101c', haze: '#193b55', line: '#82efff', hot: '#fff2a1', danger: '#ff5f64' },
    { id: 'moon', name: 'LUNAR RIFT', strap: 'LOW GRAVITY / HIGH VELOCITY', sky: '#080511', haze: '#211932', line: '#d3b6ff', hot: '#fff6db', danger: '#ff557a' },
    { id: 'jungle', name: 'GREEN CATHEDRAL', strap: 'CUT THE CANOPY', sky: '#03110d', haze: '#0e3525', line: '#5dff9d', hot: '#f0ff9a', danger: '#ff825c' },
    { id: 'cliffs', name: 'SEA CLIFF RUN', strap: 'RIDE THE CROSSWIND', sky: '#061522', haze: '#17465a', line: '#5eeaff', hot: '#fff0a5', danger: '#ff6f65' }
  ];

  let W = innerWidth;
  let H = innerHeight;
  let DPR = 1;
  let raf = 0;
  let last = 0;
  let mode = 'boot';
  let score = 0;
  let wave = 1;
  let armour = 100;
  let alchemy = 0;
  let spawnTimer = 0;
  let shotWait = 0;
  let shake = 0;
  let gameTime = 0;
  let combo = 1;
  let recoil = 0;
  let hitMarker = 0;
  let threatPulse = 0;
  let intermission = 0;
  let controlsHidden = false;
  let mission = null;
  let wingsuit = null;
  let interludeIndex = 0;
  let lastInterludeMission = 0;
  let player = { x: 0, z: 0, a: 0, speed: 0, turret: 0, distance: 0 };
  let enemies = [];
  let shots = [];
  let particles = [];
  let rings = [];
  let floaters = [];
  let stars = [];
  let keys = {};
  let mouse = { x: innerWidth / 2, y: innerHeight * .42, down: false };
  let stats = {};
  let playlist = [];
  let trackIndex = 0;
  let musicOn = true;
  let audioCtx = null;
  let engineOsc = null;
  let engineGain = null;

  function activeAlchemy() { return alchemies[alchemy]; }
  function pal() { return palettes[activeAlchemy().id]; }

  function resize() {
    DPR = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    stars = Array.from({ length: 95 }, (_, i) => ({ x: hash(i + 4), y: hash(i + 99) * .42, s: hash(i + 187) > .9 ? 2 : 1 }));
  }

  function boot() {
    resize();
    draw();
    $('#startButton').onclick = startBoot;
    $('#skipBoot').onclick = () => startBoot(true);
    $('#closeControls').onclick = toggleControls;
    $('#alchemyButton').onclick = cycleAlchemy;
    $('#musicToggle').onclick = toggleMusic;
    $('#musicPicker').onchange = pickMusic;
    $('#resumeButton').onclick = togglePause;
    $('#coinButton').onclick = newGame;
    $('#initialsForm').onsubmit = saveInitials;
    addEventListener('resize', resize);
    addEventListener('keydown', keyDown);
    addEventListener('keyup', (event) => { keys[event.key.toLowerCase()] = false; });
    canvas.addEventListener('pointermove', pointer);
    canvas.addEventListener('pointerdown', (event) => { pointer(event); mouse.down = true; fire(); });
    addEventListener('pointerup', () => { mouse.down = false; });
    addEventListener('contextmenu', (event) => event.preventDefault());
    document.addEventListener('fullscreenchange', resize);
    renderFame();
  }

  function startBoot(skip = false) {
    initAudio();
    $('#startButton').disabled = true;
    $('#boot').classList.add('booting');
    soundtrack.volume = .58;
    soundtrack.play().catch(() => {});
    const lines = ['REACTOR / MAGNETIC CONTAINMENT', 'TRACK DRIVE / LEFT / RIGHT', 'TURRET GYRO / FREE', 'RANGE COMPUTER / BALLISTIC', 'WEAK-POINT OPTICS / LIVE', 'ALCHEMY CORE / SIX PHASE', 'CREW BIOMETRICS / ACCEPTED', 'BATTLE SYSTEM / LIVE'];
    let index = 0;
    const readout = $('#bootReadout');
    const step = () => {
      readout.textContent = lines[Math.min(index, lines.length - 1)];
      sfx('boot');
      flash(.05);
      index += 1;
      if (index < lines.length && !skip) setTimeout(step, 330);
      else setTimeout(() => {
        $('#boot').classList.add('complete');
        setTimeout(() => { $('#boot').classList.add('hidden'); newGame(); }, 850);
      }, skip ? 20 : 380);
    };
    step();
  }

  function blankStats() {
    return {
      shots: 0, hits: 0, kills: 0, criticals: 0, longest: 0, bestCombo: 1,
      damage: 0, missions: 0, gates: 0, skims: 0, interludes: 0,
      start: performance.now(), types: {}, alchemy: Array(6).fill(0)
    };
  }

  function newGame() {
    score = 0;
    wave = 1;
    armour = 100;
    alchemy = 0;
    gameTime = 0;
    spawnTimer = .7;
    shotWait = 0;
    combo = 1;
    recoil = 0;
    intermission = 0;
    wingsuit = null;
    interludeIndex = 0;
    lastInterludeMission = 0;
    player = { x: 0, z: 0, a: 0, speed: 0, turret: 0, distance: 0 };
    enemies = [];
    shots = [];
    particles = [];
    rings = [];
    floaters = [];
    stats = blankStats();
    mission = createMission(wave);
    mode = 'play';
    cabinet.classList.remove('wingsuit-mode');
    $('#wingsuitHud').classList.add('hidden');
    $('#gameOver').classList.add('hidden');
    $('#coinPanel').classList.add('hidden');
    applyAlchemy(false);
    announceMission();
    updateHUD();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function createMission(number) {
    const phase = (number - 1) % 3;
    if (phase === 0) {
      const target = 7 + number * 2;
      return { type: 'eliminate', label: `CLEAR THE GRID / ${target} HOSTILES`, target, progress: 0, time: 0 };
    }
    if (phase === 1) {
      const target = 3 + Math.floor(number / 3);
      return { type: 'intercept', label: `INTERCEPT / ${target} FAST TARGETS`, target, progress: 0, time: 0 };
    }
    const target = 24 + Math.min(14, number * 2);
    return { type: 'survive', label: `HOLD THE LINE / ${target} SECONDS`, target, progress: 0, time: 0 };
  }

  function announceMission() {
    toast(`MISSION ${String(wave).padStart(2, '0')} / ${mission.label}`);
    $('#objectiveLabel').textContent = mission.label;
    $('#objectiveFill').style.width = '0%';
    sfx('wave');
  }

  function loop(time) {
    const dt = Math.min(.034, (time - last) / 1000 || 0);
    last = time;
    if (mode === 'play') update(dt);
    if (mode === 'wingsuit') updateWingsuit(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function update(dt) {
    gameTime += dt;
    stats.alchemy[alchemy] += dt;
    shotWait -= dt;
    hitMarker = Math.max(0, hitMarker - dt);
    threatPulse = Math.max(0, threatPulse - dt);
    recoil *= Math.pow(.025, dt);
    shake *= Math.pow(.025, dt);
    updatePlayer(dt);
    if (mouse.down) fire();

    if (intermission > 0) {
      intermission -= dt;
      if (intermission <= 0) {
        if (stats.missions > 0 && stats.missions % 3 === 0 && lastInterludeMission !== stats.missions) startWingsuit();
        else advanceMission();
      }
    } else {
      updateMission(dt);
      spawnTimer -= dt;
      const cap = 4 + Math.min(8, wave);
      if (spawnTimer <= 0 && enemies.length < cap) {
        spawnEnemy();
        spawnTimer = Math.max(.28, 1.85 - wave * .055);
      }
    }

    updateEnemies(dt);
    updateShots(dt);
    updateEffects(dt);
    updateHUD();
  }

  function updatePlayer(dt) {
    const throttle = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    const steering = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    const previousX = player.x;
    const previousZ = player.z;
    const targetSpeed = throttle * (keys.s ? -14 : 23);
    player.speed = lerp(player.speed, targetSpeed, 1 - Math.pow(.003, dt));
    if (!throttle) player.speed *= Math.pow(.15, dt);
    player.a += steering * dt * (1.05 + .8 * Math.abs(player.speed) / 23) * (player.speed < 0 ? -1 : 1);
    player.x += Math.sin(player.a) * player.speed * dt;
    player.z += Math.cos(player.a) * player.speed * dt;
    const moved = Math.hypot(player.x - previousX, player.z - previousZ);
    player.distance += moved;
    const desiredTurret = aimAngle();
    player.turret += angleDelta(desiredTurret, player.turret) * (1 - Math.pow(.0008, dt));
    if (engineOsc) {
      engineOsc.frequency.setTargetAtTime(42 + Math.abs(player.speed) * 1.9, audioCtx.currentTime, .08);
      engineGain.gain.setTargetAtTime(.016 + Math.abs(player.speed) * .0017, audioCtx.currentTime, .08);
    }
  }

  function updateMission(dt) {
    mission.time += dt;
    if (mission.type === 'survive') mission.progress = mission.time;
    if (mission.progress >= mission.target) completeMission();
  }

  function completeMission() {
    if (intermission > 0) return;
    const bonus = 600 + wave * 180 + Math.round(armour * 4);
    score += bonus;
    stats.missions += 1;
    intermission = 3.2;
    enemies.forEach((enemy) => { enemy.retreating = true; });
    toast(`MISSION COMPLETE / BONUS ${bonus}`);
    floaters.push({ text: `MISSION +${bonus}`, x: player.x, y: 13, z: player.z + 50, life: 2.4, col: 4 });
    sfx('mission');
  }

  function advanceMission() {
    wave += 1;
    mission = createMission(wave);
    spawnTimer = .4;
    announceMission();
  }

  function chooseEnemyType() {
    if (mission.type === 'intercept' && Math.random() < .62) return Math.random() < .25 ? 'saucer' : 'scout';
    if (mission.type === 'survive' && Math.random() < .3) return Math.random() < .5 ? 'missile' : 'heavy';
    const roll = Math.random();
    if (wave > 4 && roll < .12) return 'heavy';
    if (wave > 2 && roll < .28) return 'missile';
    if (roll < .48) return 'scout';
    if (wave > 1 && roll > .9) return 'saucer';
    return 'tank';
  }

  function spawnEnemy() {
    const type = chooseEnemyType();
    const spec = enemyTypes[type];
    const side = Math.random() < .5 ? -1 : 1;
    const far = 92 + Math.random() * 95;
    enemies.push({
      x: player.x + Math.sin(player.a) * far + side * (28 + Math.random() * 75),
      z: player.z + Math.cos(player.a) * far + Math.random() * 38,
      y: type === 'saucer' ? 11 : 0,
      type, hp: spec.hp + (wave > 7 && type === 'tank' ? 1 : 0), maxHp: spec.hp,
      cool: .8 + Math.random() * spec.cool, life: 0, a: 0, seed: Math.random() * TAU,
      marked: 0, shooting: 0, retreating: false
    });
  }

  function updateEnemies(dt) {
    const slow = activeAlchemy().enemy;
    for (const enemy of enemies) {
      const spec = enemyTypes[enemy.type];
      enemy.life += dt;
      enemy.cool -= dt;
      enemy.marked -= dt;
      const dx = player.x - enemy.x;
      const dz = player.z - enemy.z;
      const distance = Math.hypot(dx, dz);
      const toward = Math.atan2(dx, dz);
      enemy.a = toward;
      let moveAngle = toward;
      let speed = spec.speed * slow;
      if (enemy.retreating) { moveAngle += Math.PI; speed *= 1.7; }
      else if (enemy.type === 'scout') {
        moveAngle += (enemy.seed > Math.PI ? -1 : 1) * 1.15;
        if (distance < 38) moveAngle = toward + Math.PI;
        if (distance < 92 && enemy.marked <= 0) { enemy.marked = 5; threatPulse = .8; toast('SCOUT MARK / ARTILLERY HAS YOUR RANGE'); sfx('mark', directionPan(enemy.x, enemy.z)); }
      } else if (enemy.type === 'missile') {
        if (distance < 105) moveAngle += Math.PI;
        else if (distance < 145) speed = 0;
      } else if (enemy.type === 'saucer') {
        moveAngle += Math.sin(enemy.life * .8 + enemy.seed) * 1.25;
        speed *= 1.15;
      } else if (distance < spec.range * .72) moveAngle += Math.PI;
      else if (distance < spec.range) speed *= .25;
      enemy.x += Math.sin(moveAngle) * speed * dt;
      enemy.z += Math.cos(moveAngle) * speed * dt;
      if (enemy.type === 'saucer') enemy.y = 11 + Math.sin(enemy.life * 2.2 + enemy.seed) * 4;
      if (!enemy.retreating && enemy.cool <= 0 && distance < spec.range * 1.45) {
        enemy.cool = spec.cool * (.86 + Math.random() * .34);
        enemy.shooting = .28;
        enemyFire(enemy);
      }
      enemy.shooting = Math.max(0, enemy.shooting - dt);
      if (distance < (enemy.type === 'heavy' ? 10 : 7)) { damage(spec.damage, enemy.x, enemy.z); enemy.hp = 0; }
    }
  }

  function enemyFire(enemy) {
    const spec = enemyTypes[enemy.type];
    const angle = Math.atan2(player.x - enemy.x, player.z - enemy.z);
    const missile = enemy.type === 'missile';
    const speed = missile ? 32 : enemy.type === 'scout' ? 58 : 46;
    shots.push({
      x: enemy.x, y: enemy.type === 'saucer' ? enemy.y : 4, z: enemy.z,
      vx: Math.sin(angle) * speed, vy: 0, vz: Math.cos(angle) * speed,
      age: 0, life: missile ? 5.5 : 3.5, enemy: true, missile,
      damage: spec.damage, sourceX: enemy.x, sourceZ: enemy.z
    });
    threatPulse = missile ? 1.2 : .45;
    sfx(missile ? 'missile' : 'incoming', directionPan(enemy.x, enemy.z));
  }

  function aimAngle() {
    return player.a + (mouse.x / W - .5) * 1.38;
  }

  function targetRange() {
    return clamp(48 + (1 - mouse.y / H) * 174, 48, 205);
  }

  function fire() {
    if (mode !== 'play' || shotWait > 0 || intermission > 0) return;
    initAudio();
    const recipe = activeAlchemy();
    shotWait = recipe.fire;
    const angle = player.turret;
    const speed = recipe.shell;
    const range = targetRange();
    const flight = range / speed;
    const vy = recipe.gravity * flight * .5;
    const muzzleX = player.x + Math.sin(angle) * 8;
    const muzzleZ = player.z + Math.cos(angle) * 8;
    shots.push({
      x: muzzleX, y: 4.1, z: muzzleZ,
      vx: Math.sin(angle) * speed + Math.sin(player.a) * player.speed * .25,
      vy, vz: Math.cos(angle) * speed + Math.cos(player.a) * player.speed * .25,
      age: 0, life: 4, enemy: false, hit: false, power: recipe.damage,
      blast: recipe.blast, originX: player.x, originZ: player.z, gravity: recipe.gravity
    });
    stats.shots += 1;
    recoil = recipe.id === 'desert' ? 1.45 : recipe.id === 'neon' ? .55 : 1;
    for (let i = 0; i < 10; i += 1) {
      particles.push({ x: muzzleX, z: muzzleZ, y: 4, vx: (Math.random() - .5) * 9 + Math.sin(angle) * 9, vz: (Math.random() - .5) * 9 + Math.cos(angle) * 9, vy: (Math.random() - .5) * 5, life: .18 + Math.random() * .28, col: 4 });
    }
    shake = Math.max(shake, 2.5 * recoil);
    sfx(recipe.id === 'desert' ? 'heavy' : 'fire');
  }

  function updateShots(dt) {
    for (const shot of shots) {
      shot.life -= dt;
      shot.age += dt;
      if (shot.enemy) updateEnemyShot(shot, dt);
      else updatePlayerShot(shot, dt);
    }
    shots = shots.filter((shot) => shot.life > 0 && Math.hypot(shot.x - player.x, shot.z - player.z) < 360);
  }

  function updateEnemyShot(shot, dt) {
    if (shot.missile) {
      const desired = Math.atan2(player.x - shot.x, player.z - shot.z);
      const current = Math.atan2(shot.vx, shot.vz);
      const next = current + angleDelta(desired, current) * dt * .9;
      const speed = Math.hypot(shot.vx, shot.vz) + dt * 3;
      shot.vx = Math.sin(next) * speed;
      shot.vz = Math.cos(next) * speed;
      shot.y = 3 + Math.sin(shot.age * 6) * .7;
      if (Math.hypot(shot.x - player.x, shot.z - player.z) < 55) threatPulse = Math.max(threatPulse, .12);
    }
    shot.x += shot.vx * dt;
    shot.z += shot.vz * dt;
    if (Math.hypot(shot.x - player.x, shot.z - player.z) < 4.2) {
      damage(shot.damage, shot.sourceX, shot.sourceZ);
      shot.life = 0;
    }
  }

  function updatePlayerShot(shot, dt) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.z += shot.vz * dt;
    shot.vy -= shot.gravity * dt;
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue;
      const spec = enemyTypes[enemy.type];
      const horizontal = Math.hypot(shot.x - enemy.x, shot.z - enemy.z);
      const centerY = enemy.type === 'saucer' ? enemy.y : spec.height * .45;
      if (horizontal < (enemy.type === 'heavy' ? 5.8 : enemy.type === 'saucer' ? 6.5 : 4.4) && Math.abs(shot.y - centerY) < spec.height * .65 + 1.5) {
        hitEnemy(enemy, shot);
        shot.life = 0;
        shot.hit = true;
        return;
      }
    }
    if (shot.y <= 0 && shot.age > .08) {
      impactGround(shot);
      shot.life = 0;
      if (!shot.hit) combo = Math.max(1, combo - .25);
    }
  }

  function hitEnemy(enemy, shot) {
    const spec = enemyTypes[enemy.type];
    const incoming = Math.atan2(shot.vx, shot.vz);
    const rear = Math.abs(angleDelta(incoming, enemy.a)) < .62;
    const high = shot.y > spec.height * .64;
    const critical = rear || high;
    const damageValue = shot.power * (critical ? 2 : 1);
    enemy.hp -= damageValue;
    stats.hits += 1;
    if (critical) stats.criticals += 1;
    hitMarker = critical ? .34 : .18;
    const range = Math.hypot(enemy.x - shot.originX, enemy.z - shot.originZ);
    stats.longest = Math.max(stats.longest, range);
    floaters.push({ text: critical ? 'CRITICAL' : 'HIT', x: enemy.x, y: spec.height + 3, z: enemy.z, life: .8, col: critical ? 4 : 2 });
    rings.push({ x: enemy.x, z: enemy.z, r: 1, life: .35, speed: 38, col: 4 });
    if (activeAlchemy().chain) chainDamage(enemy, activeAlchemy().chain);
    if (shot.blast > 10) splashDamage(enemy.x, enemy.z, shot.blast, enemy);
    sfx(critical ? 'critical' : 'hit', directionPan(enemy.x, enemy.z));
  }

  function impactGround(shot) {
    rings.push({ x: shot.x, z: shot.z, r: 1, life: .55, speed: 32, col: 3 });
    for (let i = 0; i < 12; i += 1) {
      const angle = Math.random() * TAU;
      const speed = 4 + Math.random() * 13;
      particles.push({ x: shot.x, z: shot.z, y: .2, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, vy: 3 + Math.random() * 8, life: .35 + Math.random() * .8, col: i % 3 ? 3 : 4 });
    }
    if (shot.blast > 10) splashDamage(shot.x, shot.z, shot.blast, null);
    sfx('ground', directionPan(shot.x, shot.z));
  }

  function splashDamage(x, z, radius, exclude) {
    for (const enemy of enemies) {
      if (enemy === exclude || enemy.hp <= 0) continue;
      const distance = Math.hypot(enemy.x - x, enemy.z - z);
      if (distance < radius) enemy.hp -= lerp(1, .2, distance / radius);
    }
  }

  function chainDamage(source, count) {
    const candidates = enemies.filter((enemy) => enemy !== source && enemy.hp > 0 && Math.hypot(enemy.x - source.x, enemy.z - source.z) < 32).slice(0, count);
    for (const enemy of candidates) {
      enemy.hp -= .8;
      rings.push({ x: enemy.x, z: enemy.z, r: 1, life: .3, speed: 28, col: 2 });
      floaters.push({ text: 'ARC', x: enemy.x, y: 8, z: enemy.z, life: .55, col: 2 });
    }
  }

  function updateEffects(dt) {
    for (const particle of particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.z += particle.vz * dt;
      particle.y += particle.vy * dt;
      particle.vy -= activeAlchemy().gravity * dt;
    }
    particles = particles.filter((particle) => particle.life > 0);
    for (const ring of rings) { ring.life -= dt; ring.r += ring.speed * dt; }
    rings = rings.filter((ring) => ring.life > 0);
    for (const floater of floaters) { floater.life -= dt; floater.y += dt * 5; }
    floaters = floaters.filter((floater) => floater.life > 0);

    const dead = enemies.filter((enemy) => enemy.hp <= 0);
    for (const enemy of dead) registerKill(enemy);
    enemies = enemies.filter((enemy) => enemy.hp > 0 && Math.hypot(enemy.x - player.x, enemy.z - player.z) < 300);
  }

  function registerKill(enemy) {
    const spec = enemyTypes[enemy.type];
    const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    const rangeBonus = Math.max(0, Math.round((distance - 60) * 2));
    const award = Math.round((spec.points + rangeBonus) * combo);
    score += award;
    combo = Math.min(8, combo + .25);
    stats.kills += 1;
    stats.types[enemy.type] = (stats.types[enemy.type] || 0) + 1;
    stats.bestCombo = Math.max(stats.bestCombo, combo);
    if (mission.type === 'eliminate') mission.progress += 1;
    if (mission.type === 'intercept' && (enemy.type === 'scout' || enemy.type === 'saucer')) mission.progress += 1;
    explode(enemy.x, enemy.z, enemy.type === 'heavy' ? 1.55 : enemy.type === 'saucer' ? 1.35 : 1);
    floaters.push({ text: `+${award}`, x: enemy.x, y: spec.height + 5, z: enemy.z, life: 1.2, col: 4 });
  }

  function damage(amount, sourceX = player.x, sourceZ = player.z) {
    if (mode !== 'play') return;
    const actual = amount / activeAlchemy().armour;
    armour -= actual;
    stats.damage += actual;
    combo = 1;
    flash(.28);
    shake = 12;
    const bearing = angleDelta(Math.atan2(sourceX - player.x, sourceZ - player.z), player.a);
    floaters.push({ text: bearing > 0 ? 'IMPACT / RIGHT' : 'IMPACT / LEFT', x: player.x, y: 8, z: player.z + 28, life: .7, col: 3 });
    sfx('damage', clamp(Math.sin(bearing), -1, 1));
    if (armour <= 0) {
      armour = 0;
      explode(player.x, player.z, 2.2);
      gameOver();
    }
  }

  function explode(x, z, size = 1) {
    rings.push({ x, z, r: 2, life: .8, speed: 55 * size, col: 3 });
    for (let i = 0; i < 42 * size; i += 1) {
      const angle = Math.random() * TAU;
      const speed = (5 + Math.random() * 28) * size;
      particles.push({ x, z, y: 1 + Math.random() * 4, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, vy: 5 + Math.random() * 22, life: .5 + Math.random() * 1.7, col: i % 4 ? 3 : 4 });
    }
    shake = Math.max(shake, 12 * size);
    sfx('explode', directionPan(x, z));
  }

  function performanceRank() {
    const accuracy = stats.shots ? stats.hits / stats.shots : 0;
    const value = score / 1400 + stats.missions * 1.5 + accuracy * 4 + stats.criticals * .18;
    if (value > 16) return ['VECTOR LEGEND', 'S'];
    if (value > 11) return ['BATTLEZONE ACE', 'A'];
    if (value > 7) return ['ARMOURED MENACE', 'B'];
    if (value > 3.5) return ['TANK COMMANDER', 'C'];
    return ['CADET GUNNER', 'D'];
  }

  function favouriteAlchemy() {
    const index = stats.alchemy.indexOf(Math.max(...stats.alchemy));
    return alchemies[index].name;
  }

  function gameOver() {
    mode = 'over';
    updateHUD();
    const accuracy = stats.shots ? Math.round(stats.hits / stats.shots * 100) : 0;
    const elapsed = Math.max(0, (performance.now() - stats.start) / 1000);
    const rank = performanceRank();
    $('#finalScore').textContent = String(score).padStart(6, '0');
    $('#rankTitle').textContent = rank[0];
    $('#rankLetter').textContent = rank[1];
    $('#statAccuracy').textContent = `${accuracy}%`;
    $('#statKills').textContent = stats.kills;
    $('#statCriticals').textContent = stats.criticals;
    $('#statLongest').textContent = `${Math.round(stats.longest)}m`;
    $('#statCombo').textContent = `×${stats.bestCombo.toFixed(2)}`;
    $('#statMissions').textContent = stats.missions;
    $('#statGates').textContent = stats.gates;
    $('#statSkims').textContent = stats.skims;
    $('#statDistance').textContent = `${Math.round(player.distance)}m`;
    $('#statTime').textContent = formatTime(elapsed);
    $('#statAlchemy').textContent = favouriteAlchemy();
    setTimeout(() => {
      $('#gameOver').classList.remove('hidden');
      $('#initials').focus();
      $('#initials').select();
    }, 850);
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  }

  function saveInitials(event) {
    event.preventDefault();
    const name = ($('#initials').value.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'AAA').slice(0, 3);
    const fame = getFame();
    fame.push({ name, score, rank: performanceRank()[1], date: Date.now() });
    fame.sort((a, b) => b.score - a.score);
    localStorage.setItem('battlezoneBabyFame', JSON.stringify(fame.slice(0, 10)));
    renderFame();
    $('#gameOver').classList.add('hidden');
    $('#coinPanel').classList.remove('hidden');
    sfx('coin');
  }

  function getFame() {
    try { return JSON.parse(localStorage.getItem('battlezoneBabyFame')) || [{ name: 'AJM', score: 3200, rank: 'A' }, { name: 'COD', score: 1600, rank: 'B' }, { name: 'UFO', score: 800, rank: 'C' }]; }
    catch { return []; }
  }

  function renderFame() {
    $('#fameList').innerHTML = getFame().slice(0, 10).map((entry) => `<li><b>${entry.name}</b> <i>${entry.rank || 'C'}</i> ${String(entry.score).padStart(6, '0')}</li>`).join('');
  }

  function cycleAlchemy() {
    alchemy = (alchemy + 1) % alchemies.length;
    applyAlchemy(true);
  }

  function applyAlchemy(announce = true) {
    const recipe = activeAlchemy();
    cabinet.dataset.alchemy = recipe.id;
    $('#alchemyName').textContent = recipe.name.split(' ')[0];
    $('#alchemyTrait').textContent = recipe.desc;
    if (announce) {
      toast(`${recipe.name} / ${recipe.desc}`);
      sfx('alchemy');
      cabinet.classList.add('slice-burst');
      setTimeout(() => cabinet.classList.remove('slice-burst'), 300);
    }
  }

  function updateHUD() {
    $('#score').textContent = String(score).padStart(6, '0');
    $('#wave').textContent = String(wave).padStart(2, '0');
    $('#armour').textContent = String(Math.max(0, Math.round(armour))).padStart(3, '0');
    $('#combo').textContent = `×${combo.toFixed(2)}`;
    if (mission) {
      const amount = clamp(mission.progress / mission.target);
      $('#objectiveFill').style.width = `${amount * 100}%`;
      $('#objectiveCount').textContent = mission.type === 'survive' ? `${Math.max(0, Math.ceil(mission.target - mission.progress))}s` : `${Math.min(mission.progress, mission.target)} / ${mission.target}`;
    }
    if (mode === 'play') {
      const priority = enemies.find((enemy) => enemy.type === 'missile');
      $('#status').textContent = priority ? `PRIORITY / MISSILE CARRIER / ${Math.round(Math.hypot(priority.x - player.x, priority.z - player.z))} M` : enemies.length ? `${enemies.length} HOSTILES / NEAREST ${nearestRange()} M` : 'RADAR CLEAR / ADVANCE';
    } else $('#status').textContent = mode.toUpperCase();
  }

  function nearestRange() {
    return enemies.length ? Math.round(Math.min(...enemies.map((enemy) => Math.hypot(enemy.x - player.x, enemy.z - player.z)))) : 0;
  }

  function pointer(event) { mouse.x = event.clientX; mouse.y = event.clientY; }
  function keyDown(event) {
    const key = event.key.toLowerCase();
    keys[key] = true;
    if (['f', 'h', 'q', 'p', 'escape', ' ', 'i'].includes(key)) event.preventDefault();
    if (key === 'f') toggleFull();
    if (key === 'h') toggleControls();
    if (key === 'q') cycleAlchemy();
    if (key === 'p' || key === 'escape') togglePause();
    if (key === ' ') fire();
    if (key === 'i' && mode === 'play') startWingsuit();
  }
  function toggleControls() { controlsHidden = !controlsHidden; $('#controls').classList.toggle('hidden-controls', controlsHidden); }
  function toggleFull() { document.fullscreenElement ? document.exitFullscreen() : cabinet.requestFullscreen().catch(() => toast('FULL SCREEN UNAVAILABLE')); }
  function togglePause() {
    if (mode === 'play' || mode === 'wingsuit') { $('#pausePanel').dataset.returnMode = mode; mode = 'pause'; $('#pausePanel').classList.remove('hidden'); soundtrack.volume = .22; }
    else if (mode === 'pause') { mode = $('#pausePanel').dataset.returnMode || 'play'; $('#pausePanel').classList.add('hidden'); soundtrack.volume = .58; last = performance.now(); }
  }
  function toggleMusic() {
    musicOn = !musicOn;
    $('#musicToggle').textContent = `MUSIC ${musicOn ? 'ON' : 'OFF'}`;
    if (musicOn) soundtrack.play().catch(() => {}); else soundtrack.pause();
  }
  function pickMusic(event) {
    for (const item of playlist) URL.revokeObjectURL(item.url);
    playlist = [...event.target.files].filter((file) => file.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac)$/i.test(file.name)).map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
    if (!playlist.length) return toast('NO AUDIO FILES FOUND');
    trackIndex = 0;
    soundtrack.src = playlist[0].url;
    soundtrack.play();
    musicOn = true;
    $('#musicToggle').textContent = 'MUSIC ON';
    toast(`MUSIC / ${playlist[0].name.toUpperCase()}`);
    soundtrack.onended = () => { trackIndex = (trackIndex + 1) % playlist.length; soundtrack.src = playlist[trackIndex].url; soundtrack.play(); };
  }

  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => element.classList.remove('show'), 2200);
  }
  function flash(amount) {
    const element = $('#flash');
    element.style.opacity = amount;
    element.classList.add('on');
    setTimeout(() => { element.classList.remove('on'); element.style.opacity = ''; }, 70);
  }

  function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 44;
    engineGain.gain.value = .018;
    engineOsc.connect(engineGain).connect(audioCtx.destination);
    engineOsc.start();
  }

  function directionPan(x, z) {
    const angle = angleDelta(Math.atan2(x - player.x, z - player.z), player.a);
    return clamp(Math.sin(angle), -1, 1);
  }

  function sfx(type, pan = 0) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    let duration = .18, from = 180, to = 50, volume = .09, waveform = 'square';
    if (type === 'explode') { duration = .72; from = 95; to = 18; volume = .18; waveform = 'sawtooth'; }
    if (type === 'fire') { duration = .17; from = 620; to = 72; volume = .13; }
    if (type === 'heavy') { duration = .31; from = 210; to = 28; volume = .2; waveform = 'sawtooth'; }
    if (type === 'hit') { duration = .1; from = 980; to = 240; volume = .08; }
    if (type === 'critical') { duration = .22; from = 1500; to = 180; volume = .11; }
    if (type === 'ground') { duration = .18; from = 130; to = 38; volume = .07; waveform = 'sawtooth'; }
    if (type === 'damage') { duration = .46; from = 78; to = 25; volume = .2; waveform = 'sawtooth'; }
    if (type === 'incoming') { duration = .24; from = 1050; to = 320; volume = .055; }
    if (type === 'missile') { duration = .5; from = 280; to = 920; volume = .09; waveform = 'sawtooth'; }
    if (type === 'mark') { duration = .5; from = 1200; to = 600; volume = .07; }
    if (type === 'alchemy' || type === 'wave' || type === 'mission') { duration = .52; from = 220; to = 880; volume = .08; waveform = 'sine'; }
    if (type === 'coin') { duration = .18; from = 1400; to = 2100; volume = .1; waveform = 'sine'; }
    if (type === 'boot') { duration = .08; from = 250; to = 400; volume = .04; waveform = 'sine'; }
    if (type === 'gate') { duration = .28; from = 620; to = 1480; volume = .085; waveform = 'sine'; }
    if (type === 'skim') { duration = .16; from = 180; to = 440; volume = .045; waveform = 'sawtooth'; }
    if (type === 'winghit') { duration = .48; from = 125; to = 24; volume = .16; waveform = 'sawtooth'; }
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(10, to), now + duration);
    filter.type = 'lowpass';
    filter.frequency.value = type === 'explode' ? 850 : 4300;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    if (panner) { panner.pan.value = pan; oscillator.connect(filter).connect(gain).connect(panner).connect(audioCtx.destination); }
    else oscillator.connect(filter).connect(gain).connect(audioCtx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function startWingsuit() {
    if (mode !== 'play') return;
    const biome = wingsuitBiomes[interludeIndex % wingsuitBiomes.length];
    interludeIndex += 1;
    lastInterludeMission = stats.missions;
    enemies = []; shots = []; particles = []; rings = [];
    const gates = Array.from({ length: 14 }, (_, i) => ({
      z: 150 + i * 118,
      x: (hash(i * 7 + interludeIndex * 19) - .5) * 112,
      y: 29 + hash(i * 11 + interludeIndex * 31) * 45,
      radius: 15 + hash(i + 81) * 5,
      resolved: false
    }));
    const hazards = Array.from({ length: 17 }, (_, i) => ({
      z: 205 + i * 94,
      x: (hash(i * 13 + interludeIndex * 43) - .5) * 130,
      y: 20 + hash(i * 17 + 22) * 55,
      size: 7 + hash(i * 29) * 9,
      resolved: false
    }));
    wingsuit = { biome, x: 0, y: 54, bank: 0, distance: 0, speed: 92, time: 31, integrity: 3, gates, hazards, collected: 0, streak: 0, skimClock: 0, hitClock: 0 };
    mode = 'wingsuit';
    cabinet.classList.add('wingsuit-mode');
    $('#wingsuitHud').classList.remove('hidden');
    $('#wingsuitBiome').textContent = biome.name;
    $('#wingsuitKicker').textContent = `WINGSUIT INTERLUDE / ${biome.strap}`;
    updateWingsuitHUD();
    toast(`WINGSUIT DEPLOY / ${biome.name}`);
    sfx('wave');
  }

  function wingsuitTerrain(x, z) {
    const b = wingsuit.biome.id;
    const rough = Math.sin(z * .018 + x * .027) * 4 + Math.sin(z * .043 - x * .011) * 3;
    if (b === 'mountains') return 9 + rough + Math.max(0, Math.abs(x) - 48) * .32;
    if (b === 'moon') return 5 + rough * .45;
    if (b === 'jungle') return 12 + rough * .7 + (hash(Math.floor((z + 30) / 55)) > .72 ? 7 : 0);
    return 7 + rough * .3 + Math.max(0, Math.abs(x) - 58) * .42;
  }

  function updateWingsuit(dt) {
    const w = wingsuit;
    if (!w) return;
    gameTime += dt;
    w.time -= dt;
    w.hitClock = Math.max(0, w.hitClock - dt);
    shake *= Math.pow(.025, dt);
    const targetX = clamp((mouse.x / W - .5) * 170 + ((keys.d ? 1 : 0) - (keys.a ? 1 : 0)) * 30, -94, 94);
    const targetY = clamp(88 - mouse.y / H * 72, 17, 86);
    const previousX = w.x;
    w.x = lerp(w.x, targetX, 1 - Math.pow(.0015, dt));
    w.y = lerp(w.y, targetY, 1 - Math.pow(.0025, dt));
    w.bank = lerp(w.bank, clamp((w.x - previousX) / Math.max(dt, .001) * .008, -.8, .8), 1 - Math.pow(.008, dt));
    const targetSpeed = keys.w ? 132 : keys.s ? 67 : 94;
    w.speed = lerp(w.speed, targetSpeed, 1 - Math.pow(.018, dt));
    w.distance += w.speed * dt;
    player.distance += w.speed * dt;
    if (engineOsc) {
      engineOsc.frequency.setTargetAtTime(82 + w.speed * .55, audioCtx.currentTime, .08);
      engineGain.gain.setTargetAtTime(.012 + w.speed * .00012, audioCtx.currentTime, .08);
    }
    for (const gate of w.gates) {
      if (!gate.resolved && gate.z <= w.distance + 4) {
        gate.resolved = true;
        if (Math.hypot(w.x - gate.x, w.y - gate.y) < gate.radius) {
          w.collected += 1; w.streak += 1; stats.gates += 1;
          const points = 180 + w.streak * 55;
          score += points;
          toast(`VECTOR GATE +${points} / STREAK ${w.streak}`);
          sfx('gate'); flash(.08);
        } else w.streak = 0;
      }
    }
    for (const hazard of w.hazards) {
      if (!hazard.resolved && hazard.z <= w.distance + 3) {
        hazard.resolved = true;
        if (Math.hypot(w.x - hazard.x, w.y - hazard.y) < hazard.size + 5) wingsuitImpact();
      }
    }
    const clearance = w.y - wingsuitTerrain(w.x, w.distance + 8);
    if (clearance < 5 && w.hitClock <= 0) {
      w.y += 14;
      wingsuitImpact();
    } else if (clearance < 13) {
      w.skimClock += dt;
      if (w.skimClock >= .55) {
        w.skimClock = 0; stats.skims += 1; score += 35 + w.streak * 5; sfx('skim');
      }
    } else w.skimClock = 0;
    updateWingsuitHUD();
    if (w.time <= 0 || w.distance > 1760) finishWingsuit();
  }

  function wingsuitImpact() {
    const w = wingsuit;
    if (!w || w.hitClock > 0) return;
    w.integrity -= 1;
    w.hitClock = 1.15;
    w.streak = 0;
    shake = 18;
    flash(.32);
    sfx('winghit');
    toast(w.integrity > 0 ? `SUIT IMPACT / INTEGRITY ${w.integrity}` : 'EMERGENCY CHUTE / HARD LANDING');
    if (w.integrity <= 0) finishWingsuit(true);
  }

  function updateWingsuitHUD() {
    const w = wingsuit;
    $('#wingSpeed').textContent = Math.round(w.speed * 2.2);
    $('#wingGates').textContent = `${w.collected}/${w.gates.length}`;
    $('#wingIntegrity').textContent = '◆'.repeat(w.integrity) + '◇'.repeat(3 - w.integrity);
    $('#wingTime').textContent = `${Math.max(0, w.time).toFixed(1)}s`;
  }

  function finishWingsuit(crashed = false) {
    if (!wingsuit || mode !== 'wingsuit') return;
    const w = wingsuit;
    const clean = w.integrity === 3;
    const bonus = crashed ? 200 : 700 + w.collected * 90 + (clean ? 900 : 0);
    score += bonus;
    stats.interludes += 1;
    armour = Math.min(100, armour + (clean ? 20 : crashed ? 4 : 10));
    toast(`${crashed ? 'HARD LANDING' : clean ? 'FLAWLESS RUN' : 'WINGSUIT RECOVERED'} / +${bonus}`);
    sfx(crashed ? 'winghit' : 'mission');
    wingsuit = null;
    mode = 'play';
    cabinet.classList.remove('wingsuit-mode');
    $('#wingsuitHud').classList.add('hidden');
    intermission = 0;
    advanceMission();
  }

  function wingProject(x, y, z) {
    const depth = z - wingsuit.distance;
    if (depth < 3 || depth > 620) return null;
    const focal = Math.min(W * .82, H * 1.05);
    const scale = focal / depth;
    return { x: W / 2 + (x - wingsuit.x) * scale, y: H * .56 - (y - wingsuit.y * .16) * scale, s: scale, depth };
  }

  function wingLine(a, b, colour, alpha = 1, width = 1) {
    const A = wingProject(...a), B = wingProject(...b);
    if (!A || !B) return;
    ctx.strokeStyle = colour; ctx.globalAlpha = alpha * clamp(1 - A.depth / 700, .12, 1); ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.globalAlpha = 1;
  }

  function drawWingsuit() {
    const w = wingsuit;
    if (!w) return;
    const b = w.biome;
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, b.sky); gradient.addColorStop(.58, b.haze); gradient.addColorStop(1, b.sky);
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    drawWingWorld(b);
    const items = [
      ...w.gates.filter((g) => !g.resolved).map((g) => ({ z: g.z, fn: () => drawWingGate(g, b) })),
      ...w.hazards.filter((h) => !h.resolved).map((h) => ({ z: h.z, fn: () => drawWingHazard(h, b) }))
    ].sort((a, c) => c.z - a.z);
    items.forEach((item) => item.fn());
    drawWingPilot(b);
    ctx.restore();
    ctx.strokeStyle = b.line; ctx.globalAlpha = .18; ctx.beginPath();
    for (let i = 0; i < 38; i += 1) { const x = hash(i + Math.floor(gameTime * 8)) * W; const y = hash(i + 70) * H; ctx.moveTo(x, y); ctx.lineTo(x + (x - W / 2) * .08, y + 32 + w.speed * .12); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }

  function drawWingWorld(b) {
    const w = wingsuit;
    if (b.id === 'moon') {
      ctx.strokeStyle = b.hot; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(W * .78, H * .2, Math.min(W, H) * .11, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (let z = Math.ceil(w.distance / 45) * 45; z < w.distance + 610; z += 45) {
      const terrainLeft = wingsuitTerrain(-105, z), terrainRight = wingsuitTerrain(105, z), terrainMid = wingsuitTerrain(0, z);
      wingLine([-130, terrainLeft, z], [0, terrainMid, z], b.line, .24);
      wingLine([0, terrainMid, z], [130, terrainRight, z], b.line, .24);
      if (b.id === 'cliffs') wingLine([-58, 4, z], [58, 4, z], '#4bb7d5', .2);
      for (const x of [-120, -80, -40, 0, 40, 80, 120]) wingLine([x, wingsuitTerrain(x, z), z], [x, wingsuitTerrain(x, z + 45), z + 45], b.line, .16);
    }
    for (let i = 0; i < 19; i += 1) {
      const z = Math.ceil(w.distance / 80) * 80 + i * 80;
      const side = i % 2 ? -1 : 1;
      const x = side * (62 + hash(i + interludeIndex * 5) * 66);
      const base = wingsuitTerrain(x, z);
      const height = b.id === 'moon' ? 13 : b.id === 'jungle' ? 42 : b.id === 'cliffs' ? 60 : 48 + hash(i + 90) * 60;
      if (b.id === 'jungle') {
        wingLine([x, base, z], [x, base + height, z], b.line, .62, 2);
        for (let a = 0; a < 6; a += 1) wingLine([x, base + height, z], [x + Math.cos(a) * 18, base + height + Math.sin(a) * 7, z], b.line, .5);
      } else if (b.id === 'moon') {
        const p = wingProject(x, base, z); if (p) { ctx.strokeStyle = b.line; ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(p.x, p.y, 13 * p.s, 4 * p.s, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      } else {
        wingLine([x - 30, base, z], [x, base + height, z], b.line, .55);
        wingLine([x, base + height, z], [x + 32, base, z], b.line, .55);
        wingLine([x - 30, base, z], [x + 32, base, z], b.line, .3);
      }
    }
  }

  function drawWingGate(gate, b) {
    const p = wingProject(gate.x, gate.y, gate.z);
    if (!p) return;
    const r = gate.radius * p.s;
    ctx.strokeStyle = b.hot; ctx.shadowColor = b.hot; ctx.shadowBlur = 18; ctx.lineWidth = clamp(p.s * 1.5, 1, 4); ctx.globalAlpha = clamp(1 - p.depth / 700, .22, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r * .78, 0, TAU); ctx.stroke();
    for (let a = 0; a < 4; a += 1) { const q = a * Math.PI / 2 + gameTime; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(q) * r * .82, p.y + Math.sin(q) * r * .82); ctx.lineTo(p.x + Math.cos(q) * r * 1.18, p.y + Math.sin(q) * r * 1.18); ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }

  function drawWingHazard(hazard, b) {
    const p = wingProject(hazard.x, hazard.y, hazard.z);
    if (!p) return;
    const r = hazard.size * p.s;
    ctx.strokeStyle = b.danger; ctx.globalAlpha = clamp(1 - p.depth / 640, .2, .9); ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) { const a = i / 8 * TAU; const rr = r * (i % 2 ? .55 : 1); const x = p.x + Math.cos(a + gameTime * .4) * rr; const y = p.y + Math.sin(a + gameTime * .4) * rr; if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }

  function drawWingPilot(b) {
    const x = W / 2, y = H * .72;
    ctx.save(); ctx.translate(x, y); ctx.rotate(wingsuit.bank * .42); ctx.strokeStyle = b.hot; ctx.fillStyle = b.sky; ctx.shadowColor = b.line; ctx.shadowBlur = 15; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, -24); ctx.lineTo(-42, 4); ctx.lineTo(-13, 0); ctx.lineTo(-8, 34); ctx.lineTo(0, 11); ctx.lineTo(8, 34); ctx.lineTo(13, 0); ctx.lineTo(42, 4); ctx.lineTo(5, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -30, 6, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
  }

  function worldToScreen(x, y, z) {
    const dx = x - player.x;
    const dz = z - player.z;
    const cs = Math.cos(player.a);
    const sn = Math.sin(player.a);
    const cameraX = dx * cs - dz * sn;
    const cameraZ = dx * sn + dz * cs;
    if (cameraZ < .8) return null;
    const focal = Math.min(W * .85, H * 1.1);
    return { x: W / 2 + cameraX * focal / cameraZ, y: H * .57 - y * focal / cameraZ, s: focal / cameraZ, z: cameraZ };
  }

  function line3(a, b, colour = 2, alpha = 1, width = 1) {
    const A = worldToScreen(...a);
    const B = worldToScreen(...b);
    if (!A || !B) return;
    ctx.globalAlpha = alpha * clamp(1 - (A.z + B.z) / 650, .08, 1);
    ctx.strokeStyle = pal()[colour];
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function box3(x, z, sx, height, sz, colour = 2, y = 0) {
    const vertices = [[-sx, 0, -sz], [sx, 0, -sz], [sx, height, -sz], [-sx, height, -sz], [-sx, 0, sz], [sx, 0, sz], [sx, height, sz], [-sx, height, sz]].map((v) => [x + v[0], y + v[1], z + v[2]]);
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const edge of edges) line3(vertices[edge[0]], vertices[edge[1]], colour, .78);
  }

  function ring3(x, y, z, radius, colour = 2, alpha = 1) {
    let previous;
    for (let i = 0; i <= 28; i += 1) {
      const angle = i / 28 * TAU;
      const point = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z];
      if (previous) line3(previous, point, colour, alpha);
      previous = point;
    }
  }

  function draw() {
    if (mode === 'wingsuit') { drawWingsuit(); return; }
    const palette = pal();
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, palette[0]);
    sky.addColorStop(.64, palette[1]);
    sky.addColorStop(1, palette[0]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = palette[2];
    ctx.globalAlpha = .5;
    for (const star of stars) ctx.fillRect(star.x * W, star.y * H, star.s, star.s);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake + recoil * 5);
    drawGround();
    drawScenery();
    const items = [
      ...enemies.map((enemy) => ({ z: worldToScreen(enemy.x, enemy.y, enemy.z)?.z || -1, fn: () => drawEnemy(enemy) })),
      ...shots.map((shot) => ({ z: worldToScreen(shot.x, shot.y, shot.z)?.z || -1, fn: () => drawShot(shot) }))
    ].sort((a, b) => b.z - a.z);
    for (const item of items) item.fn();
    drawEffects();
    drawTankNose();
    ctx.restore();
    drawRadar();
    drawReticle();
    drawThreats();
    if (activeAlchemy().id === 'storm') drawRain();
    ctx.globalAlpha = .045;
    ctx.fillStyle = palette[2];
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);
    ctx.globalAlpha = 1;
  }

  function drawGround() {
    const spacing = 12;
    for (let z = -12; z < 260; z += spacing) {
      for (let x = -180; x < 180; x += spacing) {
        line3([x, 0, z], [x + spacing, 0, z], 2, .17);
        line3([x, 0, z], [x, 0, z + spacing], 2, .17);
      }
    }
    for (let i = 0; i < 28; i += 1) {
      const z = 35 + hash(i + 20) * 220;
      const x = (hash(i + 50) - .5) * 330;
      const height = 8 + hash(i + 5) * 50;
      if (activeAlchemy().id === 'neon') box3(x, z, 5, height, 5, i % 3 ? 2 : 3);
      else {
        line3([x - 9, 0, z], [x, height, z], 5, .5);
        line3([x, height, z], [x + 11, 0, z + 4], 5, .5);
        line3([x + 11, 0, z + 4], [x - 9, 0, z], 5, .35);
      }
    }
  }

  function drawScenery() {
    if (activeAlchemy().id === 'lunar') for (let i = 0; i < 5; i += 1) ring3(75, 35, 180, 28 - i * 4, 2, .55);
    if (activeAlchemy().id === 'desert') ring3(0, 55, 240, 35, 3, .65);
  }

  function drawEnemy(enemy) {
    const point = worldToScreen(enemy.x, enemy.y, enemy.z);
    if (!point) return;
    const colour = enemy.type === 'missile' ? 4 : 3;
    if (enemy.type === 'saucer') {
      ring3(enemy.x, enemy.y, enemy.z, 7, 3, 1);
      ring3(enemy.x, enemy.y + 2, enemy.z, 3, 2, .8);
      line3([enemy.x - 7, enemy.y, enemy.z], [enemy.x, enemy.y + 5, enemy.z], 2, .7);
      line3([enemy.x + 7, enemy.y, enemy.z], [enemy.x, enemy.y + 5, enemy.z], 2, .7);
    } else if (enemy.type === 'scout') {
      box3(enemy.x, enemy.z, 2.6, 2.6, 4.4, colour);
      ring3(enemy.x, 3.2, enemy.z, 2.3, colour, .8);
      for (const side of [-1, 1]) ring3(enemy.x + side * 3, 1, enemy.z, 1, 3, .65);
    } else if (enemy.type === 'missile') {
      box3(enemy.x, enemy.z, 4.2, 3.2, 6.5, colour);
      for (const side of [-1, 1]) {
        box3(enemy.x + side * 2.3, enemy.z - 1, .7, 4.8, 2.5, 4, 3);
        line3([enemy.x + side * 2.3, 7.8, enemy.z - 3], [enemy.x + side * 2.3, 10, enemy.z - 5], 4, .9);
      }
    } else if (enemy.type === 'heavy') {
      box3(enemy.x, enemy.z, 5.8, 4.6, 7.8, colour);
      box3(enemy.x, enemy.z, 3.5, 3.5, 4, colour, 4.6);
      line3([enemy.x, 7, enemy.z], [enemy.x + Math.sin(enemy.a) * 13, 7, enemy.z + Math.cos(enemy.a) * 13], 3, 1, 2);
      for (const side of [-1, 1]) for (let i = -2; i < 3; i += 1) ring3(enemy.x + side * 5.7, 1.2, enemy.z + i * 2.6, 1.3, 3, .6);
    } else {
      box3(enemy.x, enemy.z, 4, 3.8, 6, colour);
      ring3(enemy.x, 4, enemy.z, 3, colour, .8);
      line3([enemy.x, 5, enemy.z], [enemy.x + Math.sin(enemy.a) * 10, 5, enemy.z + Math.cos(enemy.a) * 10], 3, 1, 1.4);
      for (const side of [-1, 1]) for (let i = -2; i < 3; i += 1) ring3(enemy.x + side * 4, 1, enemy.z + i * 2.2, 1, 3, .55);
    }
    if (enemy.shooting) ring3(enemy.x + Math.sin(enemy.a) * 8, enemy.type === 'heavy' ? 7 : 5, enemy.z + Math.cos(enemy.a) * 8, enemy.shooting * 18, 4, 1);
    if (enemy.marked > 0) ring3(enemy.x, enemyTypes[enemy.type].height + 5, enemy.z, 3 + Math.sin(gameTime * 8), 4, .9);
  }

  function drawShot(shot) {
    const point = worldToScreen(shot.x, shot.y, shot.z);
    if (!point) return;
    ctx.fillStyle = pal()[shot.enemy ? 3 : 4];
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = shot.missile ? 22 : 14;
    ctx.beginPath();
    ctx.arc(point.x, point.y, clamp(point.s * (shot.missile ? .55 : .38), 1.5, 9), 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    line3([shot.x - shot.vx * .035, shot.y - (shot.vy || 0) * .035, shot.z - shot.vz * .035], [shot.x, shot.y, shot.z], shot.enemy ? 3 : 4, .9, shot.missile ? 3 : 2);
  }

  function drawEffects() {
    for (const ring of rings) ring3(ring.x, .2, ring.z, ring.r, ring.col, ring.life / .8);
    for (const particle of particles) {
      const point = worldToScreen(particle.x, particle.y, particle.z);
      if (!point) continue;
      ctx.fillStyle = pal()[particle.col];
      ctx.globalAlpha = clamp(particle.life);
      ctx.fillRect(point.x, point.y, Math.max(1, point.s * .13), Math.max(1, point.s * .13));
      ctx.globalAlpha = 1;
    }
    for (const floater of floaters) {
      const point = worldToScreen(floater.x, floater.y, floater.z);
      if (!point) continue;
      ctx.save();
      ctx.globalAlpha = clamp(floater.life * 2);
      ctx.fillStyle = pal()[floater.col];
      ctx.textAlign = 'center';
      ctx.font = `bold ${clamp(point.s * 1.7, 12, 24)}px monospace`;
      ctx.fillText(floater.text, point.x, point.y);
      ctx.restore();
    }
  }

  function drawTankNose() {
    const palette = pal();
    const x = W / 2;
    const y = H * .88 + recoil * 12;
    ctx.strokeStyle = palette[2];
    ctx.fillStyle = palette[1];
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - W * .12, H);
    ctx.lineTo(x - W * .08, y);
    ctx.lineTo(x + W * .08, y);
    ctx.lineTo(x + W * .12, H);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const relative = angleDelta(player.turret, player.a);
    const barrelX = x + Math.sin(relative) * W * .2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(barrelX, H * .61 + recoil * 18);
    ctx.strokeStyle = palette[4];
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = palette[2];
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawReticle() {
    const palette = pal();
    const x = mouse.x;
    const y = clamp(mouse.y, H * .2, H * .72);
    const radius = Math.min(W, H) * .035;
    ctx.strokeStyle = hitMarker > 0 ? palette[3] : palette[4];
    ctx.globalAlpha = .9;
    ctx.lineWidth = hitMarker > 0 ? 2.4 : 1;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, radius + hitMarker * 22), 0, TAU);
    ctx.stroke();
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * radius * .65, y + Math.sin(angle) * radius * .65);
      ctx.lineTo(x + Math.cos(angle) * radius * 1.35, y + Math.sin(angle) * radius * 1.35);
      ctx.stroke();
    }
    ctx.fillStyle = palette[2];
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`RANGE ${Math.round(targetRange())} M`, x, y + radius + 22);
    ctx.globalAlpha = 1;
  }

  function drawRadar() {
    if (activeAlchemy().jammed) return;
    const palette = pal();
    const radius = Math.min(58, W * .075);
    const cx = W - radius - 24;
    const cy = H - radius - 58;
    ctx.save();
    ctx.strokeStyle = palette[2];
    ctx.globalAlpha = .55;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, radius * .5, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - radius, cy); ctx.lineTo(cx + radius, cy); ctx.moveTo(cx, cy - radius); ctx.lineTo(cx, cy + radius); ctx.stroke();
    for (const enemy of enemies) {
      const dx = enemy.x - player.x;
      const dz = enemy.z - player.z;
      const cs = Math.cos(player.a), sn = Math.sin(player.a);
      const rx = clamp((dx * cs - dz * sn) / 180, -1, 1);
      const rz = clamp((dx * sn + dz * cs) / 180, -1, 1);
      ctx.fillStyle = enemy.type === 'missile' ? palette[4] : palette[3];
      ctx.fillRect(cx + rx * radius - 2, cy - rz * radius - 2, enemy.type === 'heavy' ? 5 : 3, enemy.type === 'heavy' ? 5 : 3);
    }
    ctx.restore();
  }

  function drawThreats() {
    const missiles = shots.filter((shot) => shot.enemy && shot.missile);
    if (!missiles.length && threatPulse <= 0) return;
    const palette = pal();
    ctx.save();
    ctx.strokeStyle = palette[3];
    ctx.fillStyle = palette[3];
    ctx.globalAlpha = .55 + Math.sin(gameTime * 14) * .35;
    ctx.lineWidth = 2;
    for (const missile of missiles) {
      const bearing = angleDelta(Math.atan2(missile.x - player.x, missile.z - player.z), player.a);
      const x = W / 2 + Math.sin(bearing) * W * .42;
      const y = H * .42 - Math.cos(bearing) * H * .24;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-bearing); ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.stroke(); ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('INCOMING', W / 2, H * .18);
    ctx.restore();
  }

  function drawRain() {
    ctx.strokeStyle = pal()[2];
    ctx.globalAlpha = .22;
    ctx.beginPath();
    for (let i = 0; i < 100; i += 1) {
      const x = hash(i + (gameTime | 0)) * W;
      const y = (hash(i + 73) * H + gameTime * 260) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 18);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  boot();
})();
