export type TemplateId = 'survivors' | 'runner' | 'platformer';

export interface GameTemplateSpec {
  id: TemplateId;
  name: string;
  genre: string;
  blurb: string;
  previewHelp: string;
  author: string;
  license: string;
  builtWith: string;
  scoringHow: string;
  posterUrl: string;
  buildHtml: (coin?: { name?: string; ticker?: string; imageUrl?: string }) => string;
}

function svgPosterDataUrl(bg1: string, bg2: string, accent: string, title: string, subtitle: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" shape-rendering="crispEdges">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="400" fill="url(#g)"/>
    <g opacity="0.18" fill="#ffffff">
      <rect x="40" y="48" width="8" height="8"/><rect x="140" y="90" width="8" height="8"/>
      <rect x="520" y="64" width="8" height="8"/><rect x="460" y="130" width="8" height="8"/>
      <rect x="90" y="280" width="8" height="8"/><rect x="560" y="260" width="8" height="8"/>
    </g>
    <rect x="48" y="312" width="544" height="40" fill="#15172f" stroke="${accent}" stroke-width="4"/>
    <rect x="272" y="116" width="96" height="96" rx="12" fill="${accent}" stroke="#15172f" stroke-width="8"/>
    <rect x="292" y="140" width="16" height="16" fill="#15172f"/>
    <rect x="332" y="140" width="16" height="16" fill="#15172f"/>
    <rect x="296" y="176" width="48" height="12" fill="#15172f"/>
    <text x="320" y="258" text-anchor="middle" fill="#ffc62e" font-family="monospace" font-weight="900" font-size="30">${title}</text>
    <text x="320" y="338" text-anchor="middle" fill="#fbf7ee" font-family="monospace" font-weight="700" font-size="17">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SHOWCASE_POSTER_URL = svgPosterDataUrl('#162044', '#0b0c1c', '#19c3b2', 'PIXEL FROG $PFROG', 'BUILD 15 · SURVIVE THE BEAR SWARM');
export const SURVIVORS_POSTER_URL = svgPosterDataUrl('#231642', '#0b0c1c', '#ffc62e', 'COIN SURVIVORS', 'AUTO-WEAPONS · XP GEMS · ENDLESS SWARM');
export const RUNNER_POSTER_URL = svgPosterDataUrl('#1a355b', '#0b0c1c', '#ff4fa3', 'FLIP RUNNER RACING', 'HILLS · STUNT FLIPS · TURBO COINS');
export const PLATFORMER_POSTER_URL = svgPosterDataUrl('#143d3b', '#0b0c1c', '#ffc62e', 'SKYSPROUT', 'THREE WORLDS · SUN SHARDS · PIXEL JUMPS');

export function buildCoinSurvivorsHtml(
  defaults: { name?: string; ticker?: string; imageUrl?: string; showcase?: boolean } = {}
): string {
  const defaultName = (defaults.name || (defaults.showcase ? 'PIXEL FROG' : 'COIN SURVIVORS')).replace(/[<>"']/g, '');
  const defaultTicker = (defaults.ticker || (defaults.showcase ? 'PFROG' : 'COIN')).replace(/[<>"']/g, '');
  const defaultImg = (defaults.imageUrl || '').replace(/[<>"']/g, '');
  const isShowcase = Boolean(defaults.showcase);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${defaultName}</title>
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0b0c1c;touch-action:none;user-select:none;font-family:ui-monospace,Menlo,Consolas,monospace}
  canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
(function(){
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');
  var W = 800, H = 500;
  function resize(){
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(480, window.innerWidth);
    H = Math.max(320, window.innerHeight);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  var coin = { name: ${JSON.stringify(defaultName)}, ticker: ${JSON.stringify(defaultTicker)}, imageUrl: ${JSON.stringify(defaultImg)} };
  var heroImg = null;
  function loadHero(url){
    if(!url) return;
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function(){ heroImg = im; };
    im.src = url;
  }
  loadHero(coin.imageUrl);

  if (window.PIXELPAD && window.PIXELPAD.onInit) {
    window.PIXELPAD.onInit(function(st){
      if(st && st.coin){
        coin.name = st.coin.name || coin.name;
        coin.ticker = st.coin.ticker || coin.ticker;
        if(st.coin.imageUrl && st.coin.imageUrl !== coin.imageUrl){
          coin.imageUrl = st.coin.imageUrl;
          loadHero(coin.imageUrl);
        }
      }
    });
  }

  var audioCtx = null;
  function beep(freq, dur, type){
    if(window.PIXELPAD && window.PIXELPAD.muted) return;
    try {
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(0.05, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch(_){}
  }

  var keys = {};
  window.addEventListener('keydown', function(e){
    keys[e.key.toLowerCase()] = true;
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
    if(gameOver && (e.key === ' ' || e.key === 'Enter')) reset();
  });
  window.addEventListener('keyup', function(e){ keys[e.key.toLowerCase()] = false; });

  var touch = { active: false, sx: 0, sy: 0, dx: 0, dy: 0 };
  canvas.addEventListener('pointerdown', function(e){
    if(gameOver){ reset(); return; }
    touch.active = true; touch.sx = e.clientX; touch.sy = e.clientY; touch.dx = 0; touch.dy = 0;
  });
  canvas.addEventListener('pointermove', function(e){
    if(!touch.active) return;
    touch.dx = e.clientX - touch.sx;
    touch.dy = e.clientY - touch.sy;
  });
  window.addEventListener('pointerup', function(){ touch.active = false; touch.dx = 0; touch.dy = 0; });

  var player, bullets, enemies, gems, particles, score, level, xp, xpNeed, hp, maxHp, waveTimer, fireTimer, orbitAngle, dashCd, gameOver, lastSentScore;
  function reset(){
    player = { x: 0, y: 0, speed: 215, weapons: 1 };
    bullets = []; enemies = []; gems = []; particles = [];
    score = 0; level = 1; xp = 0; xpNeed = 6; hp = 100; maxHp = 100;
    waveTimer = 0; fireTimer = 0; orbitAngle = 0; dashCd = 0;
    gameOver = false; lastSentScore = -1;
    for(var i=0;i<5;i++) spawnEnemy(1);
  }

  function spawnEnemy(t){
    var ang = Math.random() * Math.PI * 2;
    var dist = Math.max(W, H) * 0.62;
    var isBoss = ${isShowcase ? 'true' : 'false'} && score > 0 && enemies.length < 18 && Math.random() < 0.08;
    enemies.push({
      x: player.x + Math.cos(ang)*dist,
      y: player.y + Math.sin(ang)*dist,
      hp: isBoss ? 14 + t*4 : 2 + Math.floor(t * 0.8),
      maxHp: isBoss ? 14 + t*4 : 2 + Math.floor(t * 0.8),
      r: isBoss ? 22 : 13,
      spd: (isBoss ? 68 : 82 + Math.min(95, t * 5)) * (0.9 + Math.random()*0.25),
      boss: isBoss,
      color: isBoss ? '#ff4fa3' : (t % 2 === 0 ? '#d42b1e' : '#e0533c')
    });
  }

  reset();
  var last = performance.now();

  function step(now){
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if(!gameOver){
      var mx = 0, my = 0;
      if(keys['arrowleft'] || keys['a']) mx -= 1;
      if(keys['arrowright'] || keys['d']) mx += 1;
      if(keys['arrowup'] || keys['w']) my -= 1;
      if(keys['arrowdown'] || keys['s']) my += 1;
      if(touch.active && (Math.abs(touch.dx) > 6 || Math.abs(touch.dy) > 6)){
        var tl = Math.hypot(touch.dx, touch.dy) || 1;
        mx = touch.dx / tl; my = touch.dy / tl;
      } else if(mx !== 0 || my !== 0){
        var kl = Math.hypot(mx, my);
        mx /= kl; my /= kl;
      }

      dashCd = Math.max(0, dashCd - dt);
      var mult = 1;
      if((keys[' '] || keys['shift']) && dashCd <= 0 && (mx !== 0 || my !== 0)){
        mult = 3.2; dashCd = 1.6; beep(520, 0.08, 'triangle');
      }
      player.x += mx * player.speed * mult * dt;
      player.y += my * player.speed * mult * dt;

      orbitAngle += dt * (2.4 + level * 0.18);
      fireTimer -= dt;
      if(fireTimer <= 0 && enemies.length > 0){
        fireTimer = Math.max(0.16, 0.48 - level * 0.03);
        var nearest = enemies[0], bestD = 1e9;
        for(var i=0;i<enemies.length;i++){
          var d = Math.hypot(enemies[i].x - player.x, enemies[i].y - player.y);
          if(d < bestD){ bestD = d; nearest = enemies[i]; }
        }
        if(nearest && bestD < 520){
          var baseA = Math.atan2(nearest.y - player.y, nearest.x - player.x);
          var count = Math.min(4, 1 + Math.floor(level / 3));
          for(var s=0;s<count;s++){
            var a = baseA + (s - (count-1)/2) * 0.18;
            bullets.push({ x: player.x, y: player.y, vx: Math.cos(a)*460, vy: Math.sin(a)*460, life: 1.2 });
          }
          beep(660, 0.04, 'square');
        }
      }

      waveTimer += dt;
      if(waveTimer >= Math.max(0.28, 0.95 - level * 0.05)){
        waveTimer = 0;
        if(enemies.length < 55) spawnEnemy(level);
      }

      for(var bi=bullets.length-1;bi>=0;bi--){
        var b = bullets[bi];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if(b.life <= 0){ bullets.splice(bi,1); continue; }
        for(var ei=enemies.length-1;ei>=0;ei--){
          var e = enemies[ei];
          if(Math.hypot(b.x - e.x, b.y - e.y) < e.r + 6){
            e.hp -= 1;
            bullets.splice(bi,1);
            if(e.hp <= 0){
              gems.push({ x: e.x, y: e.y, v: e.boss ? 5 : 1 });
              score += e.boss ? 120 : 25;
              for(var p=0;p<6;p++){
                var pa = Math.random()*6.28;
                particles.push({ x:e.x, y:e.y, vx:Math.cos(pa)*90, vy:Math.sin(pa)*90, life:0.35, c:e.color });
              }
              enemies.splice(ei,1);
              beep(280 + (score%200), 0.05, 'sawtooth');
            }
            break;
          }
        }
      }

      // Orbiting shield blades from level 2+
      var blades = Math.min(5, Math.floor(level / 2));
      for(var bl=0;bl<blades;bl++){
        var ba = orbitAngle + (bl * Math.PI * 2 / blades);
        var bx = player.x + Math.cos(ba) * 58;
        var by = player.y + Math.sin(ba) * 58;
        for(var ej=enemies.length-1;ej>=0;ej--){
          var en = enemies[ej];
          if(Math.hypot(bx - en.x, by - en.y) < en.r + 9){
            en.hp -= dt * 8;
            if(en.hp <= 0){
              gems.push({ x: en.x, y: en.y, v: 1 });
              score += 25;
              enemies.splice(ej,1);
            }
          }
        }
      }

      for(var k=enemies.length-1;k>=0;k--){
        var em = enemies[k];
        var ea = Math.atan2(player.y - em.y, player.x - em.x);
        em.x += Math.cos(ea) * em.spd * dt;
        em.y += Math.sin(ea) * em.spd * dt;
        if(Math.hypot(em.x - player.x, em.y - player.y) < em.r + 16){
          hp -= (em.boss ? 34 : 20) * dt;
          if(hp <= 0){
            hp = 0; gameOver = true;
            beep(140, 0.3, 'sawtooth');
            if(window.PIXELPAD) window.PIXELPAD.score(score, true);
          }
        }
      }

      for(var gi=gems.length-1;gi>=0;gi--){
        var gm = gems[gi];
        var gd = Math.hypot(gm.x - player.x, gm.y - player.y);
        if(gd < 110){
          gm.x += (player.x - gm.x) * 6 * dt;
          gm.y += (player.y - gm.y) * 6 * dt;
        }
        if(gd < 22){
          xp += gm.v;
          score += gm.v * 10;
          gems.splice(gi,1);
          beep(880, 0.04, 'sine');
          if(xp >= xpNeed){
            xp -= xpNeed;
            level++;
            xpNeed = Math.floor(xpNeed * 1.35 + 3);
            hp = Math.min(maxHp, hp + 20);
            beep(1040, 0.12, 'triangle');
          }
        }
      }

      for(var pi=particles.length-1;pi>=0;pi--){
        var pt = particles[pi];
        pt.x += pt.vx*dt; pt.y += pt.vy*dt; pt.life -= dt;
        if(pt.life <= 0) particles.splice(pi,1);
      }

      if(score !== lastSentScore){
        lastSentScore = score;
        if(window.PIXELPAD) window.PIXELPAD.score(score, false);
      }
    }

    // Render arena
    ctx.fillStyle = '#0b0c1c';
    ctx.fillRect(0, 0, W, H);
    var cx = W/2 - player.x, cy = H/2 - player.y;

    ctx.strokeStyle = '#1b1f42';
    ctx.lineWidth = 2;
    var gs = 64;
    var ox = ((cx % gs) + gs) % gs, oy = ((cy % gs) + gs) % gs;
    ctx.beginPath();
    for(var gx=ox; gx<W; gx+=gs){ ctx.moveTo(gx,0); ctx.lineTo(gx,H); }
    for(var gy=oy; gy<H; gy+=gs){ ctx.moveTo(0,gy); ctx.lineTo(W,gy); }
    ctx.stroke();

    // Gems
    for(var g2=0;g2<gems.length;g2++){
      var gm2 = gems[g2];
      ctx.fillStyle = gm2.v > 1 ? '#ff4fa3' : '#19c3b2';
      ctx.fillRect(cx + gm2.x - 5, cy + gm2.y - 5, 10, 10);
    }

    // Orbit blades
    var bCount = Math.min(5, Math.floor(level / 2));
    ctx.fillStyle = '#ffc62e';
    for(var b2=0;b2<bCount;b2++){
      var a2 = orbitAngle + (b2 * Math.PI * 2 / bCount);
      ctx.beginPath();
      ctx.arc(W/2 + Math.cos(a2)*58, H/2 + Math.sin(a2)*58, 7, 0, Math.PI*2);
      ctx.fill();
    }

    // Bullets
    ctx.fillStyle = '#ffc62e';
    for(var b3=0;b3<bullets.length;b3++){
      ctx.fillRect(cx + bullets[b3].x - 4, cy + bullets[b3].y - 4, 8, 8);
    }

    // Enemies
    for(var e2=0;e2<enemies.length;e2++){
      var en2 = enemies[e2];
      var ex = cx + en2.x, ey = cy + en2.y;
      ctx.fillStyle = en2.color;
      ctx.beginPath();
      ctx.arc(ex, ey, en2.r, 0, Math.PI*2);
      ctx.fill();
      ctx.strokeStyle = '#15172f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(ex - 5, ey - 4, 3, 3);
      ctx.fillRect(ex + 2, ey - 4, 3, 3);
    }

    // Particles
    for(var p2=0;p2<particles.length;p2++){
      ctx.fillStyle = particles[p2].c;
      ctx.fillRect(cx + particles[p2].x - 3, cy + particles[p2].y - 3, 6, 6);
    }

    // Hero (coin image or pixel frog/coin avatar)
    ctx.save();
    ctx.beginPath();
    ctx.arc(W/2, H/2, 20, 0, Math.PI*2);
    ctx.closePath();
    ctx.fillStyle = '#19c3b2';
    ctx.fill();
    if(heroImg){
      ctx.save();
      ctx.clip();
      ctx.drawImage(heroImg, W/2 - 20, H/2 - 20, 40, 40);
      ctx.restore();
    } else {
      ctx.fillStyle = '#15172f';
      ctx.fillRect(W/2 - 8, H/2 - 6, 5, 5);
      ctx.fillRect(W/2 + 3, H/2 - 6, 5, 5);
      ctx.fillRect(W/2 - 6, H/2 + 5, 12, 3);
    }
    ctx.strokeStyle = '#ffc62e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // HP Bar under hero
    ctx.fillStyle = '#15172f';
    ctx.fillRect(W/2 - 22, H/2 + 25, 44, 7);
    ctx.fillStyle = hp > 35 ? '#19c3b2' : '#d42b1e';
    ctx.fillRect(W/2 - 20, H/2 + 27, Math.max(0, 40 * (hp / maxHp)), 3);

    // Top HUD
    ctx.fillStyle = 'rgba(21,23,47,0.86)';
    ctx.fillRect(12, 12, Math.min(W - 24, 340), 42);
    ctx.strokeStyle = '#ffc62e';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, Math.min(W - 24, 340), 42);
    ctx.fillStyle = '#ffc62e';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('$' + coin.ticker + ' · LVL ' + level + ' · SCORE ' + score, 22, 30);
    ctx.fillStyle = '#19c3b2';
    ctx.fillRect(22, 38, Math.min(300, W - 52) * (xp / xpNeed), 6);

    if(gameOver){
      ctx.fillStyle = 'rgba(11,12,28,0.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffc62e';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RUN OVER · ' + score + ' PTS', W/2, H/2 - 12);
      ctx.fillStyle = '#fbf7ee';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('Press SPACE or tap to play again', W/2, H/2 + 24);
      ctx.textAlign = 'start';
    }

    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();
</script>
</body>
</html>`;
}

export function buildFlipRunnerHtml(defaults: { name?: string; ticker?: string; imageUrl?: string } = {}): string {
  const defaultName = (defaults.name || 'FLIP RUNNER').replace(/[<>"']/g, '');
  const defaultTicker = (defaults.ticker || 'FLIP').replace(/[<>"']/g, '');
  const defaultImg = (defaults.imageUrl || '').replace(/[<>"']/g, '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${defaultName}</title>
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0b0c1c;touch-action:none;user-select:none;font-family:ui-monospace,Menlo,Consolas,monospace}
  canvas{display:block;width:100%;height:100%}
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
(function(){
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');
  var W = 800, H = 500;
  function resize(){
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(480, window.innerWidth);
    H = Math.max(320, window.innerHeight);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize', resize); resize();

  var coin = { name: ${JSON.stringify(defaultName)}, ticker: ${JSON.stringify(defaultTicker)}, imageUrl: ${JSON.stringify(defaultImg)} };
  var coinImg = null;
  function loadImg(u){ if(!u) return; var i = new Image(); i.crossOrigin='anonymous'; i.onload=function(){coinImg=i;}; i.src=u; }
  loadImg(coin.imageUrl);
  if(window.PIXELPAD && window.PIXELPAD.onInit){
    window.PIXELPAD.onInit(function(st){
      if(st && st.coin){
        coin.name = st.coin.name || coin.name;
        coin.ticker = st.coin.ticker || coin.ticker;
        if(st.coin.imageUrl){ coin.imageUrl = st.coin.imageUrl; loadImg(coin.imageUrl); }
      }
    });
  }

  function terrainY(x){
    return H * 0.68 + Math.sin(x * 0.0045) * 48 + Math.sin(x * 0.011) * 26 - Math.cos(x * 0.002) * 32;
  }

  var keys = {}, touchLeft = false, touchRight = false;
  window.addEventListener('keydown', function(e){
    keys[e.key.toLowerCase()] = true;
    if(over && (e.key === ' ' || e.key === 'Enter')) reset();
  });
  window.addEventListener('keyup', function(e){ keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointerdown', function(e){
    if(over){ reset(); return; }
    if(e.clientX < W * 0.5) touchLeft = true; else touchRight = true;
  });
  window.addEventListener('pointerup', function(){ touchLeft = false; touchRight = false; });

  var car, pickups, fuel, score, flips, airRot, over, lastScore;
  function reset(){
    car = { x: 120, y: terrainY(120) - 24, vx: 160, vy: 0, ang: 0, grounded: false };
    pickups = [];
    for(var x=340; x<40000; x+=190){
      pickups.push({ x: x, y: terrainY(x) - 36, fuel: x % 950 === 0, taken: false });
    }
    fuel = 100; score = 0; flips = 0; airRot = 0; over = false; lastScore = -1;
  }
  reset();

  var last = performance.now();
  function loop(now){
    var dt = Math.min(0.04, (now - last) / 1000); last = now;
    if(!over){
      var gas = keys['arrowright'] || keys['d'] || keys['w'] || keys['arrowup'] || touchRight;
      var brake = keys['arrowleft'] || keys['a'] || keys['s'] || keys['arrowdown'] || touchLeft;

      fuel = Math.max(0, fuel - dt * 4.8);
      if(fuel <= 0 && car.vx < 25){
        over = true;
        if(window.PIXELPAD) window.PIXELPAD.score(score, true);
      }

      if(car.grounded){
        if(gas && fuel > 0) car.vx = Math.min(540, car.vx + 320 * dt);
        else if(brake) car.vx = Math.max(60, car.vx - 300 * dt);
        else car.vx = Math.max(110, car.vx - 70 * dt);
      } else {
        if(gas){ car.ang -= 3.7 * dt; airRot -= 3.7 * dt; }
        if(brake){ car.ang += 3.7 * dt; airRot += 3.7 * dt; }
        if(Math.abs(airRot) >= Math.PI * 1.85){
          flips++; score += 250; airRot = 0;
        }
      }

      car.vy += 690 * dt;
      car.x += car.vx * dt;
      car.y += car.vy * dt;

      var gy = terrainY(car.x);
      var slope = Math.atan2(terrainY(car.x + 8) - terrainY(car.x - 8), 16);
      if(car.y >= gy - 18){
        if(!car.grounded && Math.cos(car.ang - slope) < -0.35){
          over = true;
          if(window.PIXELPAD) window.PIXELPAD.score(score, true);
        }
        car.y = gy - 18;
        car.vy = Math.min(0, car.vy);
        if(gas && Math.sin(slope) < -0.22) car.vy = -180;
        car.ang = car.ang * 0.72 + slope * 0.28;
        car.grounded = true;
        airRot = 0;
      } else {
        car.grounded = false;
      }

      score = Math.max(score, Math.floor(car.x / 8) + flips * 250);
      for(var i=0;i<pickups.length;i++){
        var p = pickups[i];
        if(!p.taken && Math.hypot(p.x - car.x, p.y - car.y) < 34){
          p.taken = true;
          if(p.fuel) fuel = Math.min(100, fuel + 45);
          score += p.fuel ? 150 : 60;
        }
      }

      if(score !== lastScore){
        lastScore = score;
        if(window.PIXELPAD) window.PIXELPAD.score(score, false);
      }
    }

    ctx.fillStyle = '#0b0c1c';
    ctx.fillRect(0,0,W,H);
    var camX = car.x - W * 0.28;

    // Terrain polygon
    ctx.beginPath();
    ctx.moveTo(0, H);
    for(var sx=0; sx<=W+16; sx+=12){
      ctx.lineTo(sx, terrainY(camX + sx));
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = '#2b3ce3';
    ctx.fill();
    ctx.strokeStyle = '#ffc62e';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pickups
    for(var j=0;j<pickups.length;j++){
      var pk = pickups[j];
      if(pk.taken || pk.x < camX - 40 || pk.x > camX + W + 40) continue;
      var px = pk.x - camX;
      if(pk.fuel){
        ctx.fillStyle = '#19c3b2';
        ctx.fillRect(px - 10, pk.y - 12, 20, 24);
      } else {
        ctx.save();
        ctx.beginPath(); ctx.arc(px, pk.y, 13, 0, Math.PI*2); ctx.closePath();
        ctx.fillStyle = '#ffc62e'; ctx.fill();
        if(coinImg){ ctx.clip(); ctx.drawImage(coinImg, px-13, pk.y-13, 26, 26); }
        ctx.restore();
      }
    }

    // Rider
    ctx.save();
    ctx.translate(car.x - camX, car.y);
    ctx.rotate(car.ang);
    ctx.fillStyle = '#d42b1e';
    ctx.fillRect(-24, -12, 48, 16);
    ctx.fillStyle = '#ffc62e';
    ctx.fillRect(-10, -22, 20, 12);
    ctx.fillStyle = '#fbf7ee';
    ctx.beginPath(); ctx.arc(-15, 8, 9, 0, Math.PI*2); ctx.arc(15, 8, 9, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    // HUD
    ctx.fillStyle = 'rgba(21,23,47,0.88)';
    ctx.fillRect(12, 12, 310, 44);
    ctx.strokeStyle = '#ffc62e'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, 310, 44);
    ctx.fillStyle = '#ffc62e'; ctx.font = 'bold 14px monospace';
    ctx.fillText('$' + coin.ticker + ' · SCORE ' + score + ' · FLIPS ' + flips, 22, 31);
    ctx.fillStyle = fuel > 25 ? '#19c3b2' : '#d42b1e';
    ctx.fillRect(22, 39, 2.8 * fuel, 7);

    if(over){
      ctx.fillStyle = 'rgba(11,12,28,0.82)'; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '#ffc62e'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center';
      ctx.fillText('CRASHED · ' + score + ' PTS', W/2, H/2 - 10);
      ctx.fillStyle = '#fbf7ee'; ctx.font = 'bold 15px monospace';
      ctx.fillText('Press SPACE or tap to race again', W/2, H/2 + 24);
      ctx.textAlign = 'start';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;
}

export function buildSkySproutHtml(defaults: { name?: string; ticker?: string; imageUrl?: string } = {}): string {
  const defaultName = (defaults.name || 'SKYSPROUT').replace(/[<>"']/g, '');
  const defaultTicker = (defaults.ticker || 'SPROUT').replace(/[<>"']/g, '');
  const defaultImg = (defaults.imageUrl || '').replace(/[<>"']/g, '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${defaultName}</title>
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0b0c1c;touch-action:none;user-select:none;font-family:ui-monospace,Menlo,Consolas,monospace}
  canvas{display:block;width:100%;height:100%}
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
(function(){
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');
  var W = 800, H = 500;
  function resize(){
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(480, window.innerWidth); H = Math.max(320, window.innerHeight);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize', resize); resize();

  var coin = { name: ${JSON.stringify(defaultName)}, ticker: ${JSON.stringify(defaultTicker)}, imageUrl: ${JSON.stringify(defaultImg)} };
  var coinImg = null;
  function loadImg(u){ if(!u) return; var i=new Image(); i.crossOrigin='anonymous'; i.onload=function(){coinImg=i;}; i.src=u; }
  loadImg(coin.imageUrl);
  if(window.PIXELPAD && window.PIXELPAD.onInit){
    window.PIXELPAD.onInit(function(st){
      if(st && st.coin){
        coin.name = st.coin.name || coin.name;
        coin.ticker = st.coin.ticker || coin.ticker;
        if(st.coin.imageUrl){ coin.imageUrl = st.coin.imageUrl; loadImg(coin.imageUrl); }
      }
    });
  }

  var keys = {}, touchDir = 0, touchJump = false;
  window.addEventListener('keydown', function(e){
    keys[e.key.toLowerCase()] = true;
    if(over && (e.key === ' ' || e.key === 'Enter')) reset();
  });
  window.addEventListener('keyup', function(e){ keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointerdown', function(e){
    if(over){ reset(); return; }
    if(e.clientY < H * 0.55) touchJump = true;
    touchDir = e.clientX < W * 0.5 ? -1 : 1;
  });
  window.addEventListener('pointerup', function(){ touchDir = 0; touchJump = false; });

  var hero, platforms, shards, score, maxHeight, over, lastScore;
  function reset(){
    hero = { x: W/2, y: H - 90, vx: 0, vy: -420 };
    platforms = [{ x: W/2 - 70, y: H - 50, w: 140, spring: false }];
    shards = [];
    for(var i=1; i<260; i++){
      var px = 50 + ((i * 173) % Math.max(200, W - 180));
      var py = H - 50 - i * 74;
      platforms.push({ x: px, y: py, w: 96, spring: i % 7 === 0 });
      if(i % 2 === 0) shards.push({ x: px + 48, y: py - 26, taken: false });
    }
    score = 0; maxHeight = 0; over = false; lastScore = -1;
  }
  reset();

  var last = performance.now();
  function loop(now){
    var dt = Math.min(0.04, (now - last) / 1000); last = now;
    if(!over){
      var dir = touchDir;
      if(keys['arrowleft'] || keys['a']) dir = -1;
      if(keys['arrowright'] || keys['d']) dir = 1;
      hero.vx = dir * 290;
      hero.vy += 880 * dt;
      hero.x += hero.vx * dt;
      hero.y += hero.vy * dt;
      if(hero.x < -16) hero.x = W + 16;
      if(hero.x > W + 16) hero.x = -16;

      if(hero.vy > 0){
        for(var i=0;i<platforms.length;i++){
          var pf = platforms[i];
          if(hero.x > pf.x - 14 && hero.x < pf.x + pf.w + 14 && hero.y + 18 >= pf.y && hero.y + 18 <= pf.y + 22){
            hero.vy = pf.spring ? -760 : -510;
            break;
          }
        }
      }

      for(var s=0;s<shards.length;s++){
        var sh = shards[s];
        if(!sh.taken && Math.hypot(sh.x - hero.x, sh.y - hero.y) < 28){
          sh.taken = true;
          score += 100;
        }
      }

      var climbed = Math.max(0, Math.floor((H - 90 - hero.y) / 6));
      if(climbed > maxHeight){
        score += (climbed - maxHeight);
        maxHeight = climbed;
      }

      var camY = Math.min(0, hero.y - H * 0.45);
      if(hero.y - camY > H + 60){
        over = true;
        if(window.PIXELPAD) window.PIXELPAD.score(score, true);
      }

      if(score !== lastScore){
        lastScore = score;
        if(window.PIXELPAD) window.PIXELPAD.score(score, false);
      }
    }

    var cam = Math.min(0, hero.y - H * 0.45);
    ctx.fillStyle = '#0b0c1c'; ctx.fillRect(0,0,W,H);

    for(var p=0;p<platforms.length;p++){
      var pl = platforms[p];
      var py2 = pl.y - cam;
      if(py2 < -30 || py2 > H + 30) continue;
      ctx.fillStyle = pl.spring ? '#ff4fa3' : '#19c3b2';
      ctx.fillRect(pl.x, py2, pl.w, 12);
      ctx.strokeStyle = '#fbf7ee'; ctx.lineWidth = 2; ctx.strokeRect(pl.x, py2, pl.w, 12);
    }

    for(var j=0;j<shards.length;j++){
      var sd = shards[j];
      var sy2 = sd.y - cam;
      if(sd.taken || sy2 < -30 || sy2 > H + 30) continue;
      ctx.save();
      ctx.beginPath(); ctx.arc(sd.x, sy2, 12, 0, Math.PI*2); ctx.closePath();
      ctx.fillStyle = '#ffc62e'; ctx.fill();
      if(coinImg){ ctx.clip(); ctx.drawImage(coinImg, sd.x-12, sy2-12, 24, 24); }
      ctx.restore();
    }

    // Sprout hero
    var hy = hero.y - cam;
    ctx.fillStyle = '#ffc62e';
    ctx.beginPath(); ctx.arc(hero.x, hy, 16, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#19c3b2';
    ctx.fillRect(hero.x - 3, hy - 26, 6, 10);
    ctx.fillRect(hero.x + 3, hy - 26, 8, 5);

    ctx.fillStyle = 'rgba(21,23,47,0.88)';
    ctx.fillRect(12, 12, 290, 38);
    ctx.strokeStyle = '#ffc62e'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, 290, 38);
    ctx.fillStyle = '#ffc62e'; ctx.font = 'bold 14px monospace';
    ctx.fillText('$' + coin.ticker + ' · ALTITUDE ' + score, 22, 36);

    if(over){
      ctx.fillStyle = 'rgba(11,12,28,0.82)'; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '#ffc62e'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center';
      ctx.fillText('FELL · ' + score + ' PTS', W/2, H/2 - 10);
      ctx.fillStyle = '#fbf7ee'; ctx.font = 'bold 15px monospace';
      ctx.fillText('Press SPACE or tap to sprout again', W/2, H/2 + 24);
      ctx.textAlign = 'start';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;
}

export const GAME_TEMPLATES: GameTemplateSpec[] = [
  {
    id: 'survivors',
    name: 'Coin Survivors',
    genre: 'Survivors',
    blurb: 'Outlast the swarm. Every level-up is a new weapon. Your picture is the hero.',
    previewHelp: 'Press start to try it. Your picture is the hero. Move with the arrow keys or a thumb. Weapons fire by themselves.',
    author: 'PixelSite',
    license: 'Ours',
    builtWith: 'Claude',
    scoringHow: 'Points from defeated enemies and XP gems when your run ends.',
    posterUrl: SURVIVORS_POSTER_URL,
    buildHtml: (coin) => buildCoinSurvivorsHtml(coin)
  },
  {
    id: 'runner',
    name: 'Flip Runner Racing',
    genre: 'Hill racing',
    blurb: 'Ten tracks of hills, ice and collapsing bridges. Flips pay. Your picture is every coin on the track.',
    previewHelp: 'Hold right/up (or tap the right half) for gas and air backflips; left/down to brake and level out.',
    author: 'Mark Castle (adapted)',
    license: 'MIT',
    builtWith: 'Claude Fable 5',
    scoringHow: 'Distance reached plus 250 bonus points per clean stunt flip and track coins.',
    posterUrl: RUNNER_POSTER_URL,
    buildHtml: (coin) => buildFlipRunnerHtml(coin)
  },
  {
    id: 'platformer',
    name: 'SkySprout',
    genre: 'Platformer',
    blurb: 'Three worlds, nine sun shards and one determined sprout. Your picture is every coin in the level.',
    previewHelp: 'Steer left/right with arrow keys, A/D, or screen halves to bounce higher and collect coin shards.',
    author: 'DUBSOpenHub (adapted)',
    license: 'MIT',
    builtWith: 'GPT-6 Astra',
    scoringHow: 'Altitude climbed plus 100 bonus points for every coin shard collected.',
    posterUrl: PLATFORMER_POSTER_URL,
    buildHtml: (coin) => buildSkySproutHtml(coin)
  }
];

export function getTemplateById(id?: string | null): GameTemplateSpec {
  return GAME_TEMPLATES.find((t) => t.id === id) || GAME_TEMPLATES[0];
}
