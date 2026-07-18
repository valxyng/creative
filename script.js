/* Music Visual Experience — dependency-free Web Audio / Canvas implementation. */
const audio = document.getElementById('audio');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d', { alpha: true });
const ui = {
  root: document.documentElement, file: document.getElementById('audioFile'), play: document.getElementById('playButton'),
  progress: document.getElementById('progress'), volume: document.getElementById('volume'), current: document.getElementById('currentTime'),
  duration: document.getElementById('duration'), title: document.getElementById('playerTitle'), track: document.getElementById('trackName'),
  status: document.getElementById('statusText'), modeButton: document.getElementById('modeButton'), modeName: document.getElementById('modeName'),
  values: ['visual', 'bass', 'energy'].map(id => document.getElementById(`${id}Value`)),
  lines: ['visual', 'bass', 'energy'].map(id => document.getElementById(`${id}Line`))
};
let audioContext, analyser, source, frequencyData, objectUrl;
let width = 0, height = 0, dpr = 1, mode = 0, hue = 182;
const modes = ['ОРБИТА', 'ВОЛНЫ', 'ЧАСТИЦЫ', 'ЛИНИИ', 'ЛУЧИ'];
const particleCount = 340;
const particles = Array.from({ length: particleCount }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() * .9 + .1, seed: Math.random() * 100 }));
const audioStats = { bass: 0, mid: 0, treble: 0, volume: 0, visual: 0 };

function resize() { dpr = Math.min(window.devicePixelRatio || 1, 2); width = innerWidth; height = innerHeight; canvas.width = width * dpr; canvas.height = height * dpr; canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function avg(from, to) { let sum = 0; for (let i = from; i < to; i++) sum += frequencyData[i]; return sum / ((to - from) * 255); }
function setupAudio() { if (audioContext) return; audioContext = new (window.AudioContext || window.webkitAudioContext)(); analyser = audioContext.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = .78; frequencyData = new Uint8Array(analyser.frequencyBinCount); source = audioContext.createMediaElementSource(audio); source.connect(analyser); analyser.connect(audioContext.destination); }
function setRange(range, value) { range.style.setProperty('--value', `${value}%`); }
function formatTime(seconds) { if (!Number.isFinite(seconds)) return '0:00'; return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`; }
function getAudioData() {
  if (!analyser || audio.paused) { Object.assign(audioStats, { bass: 0, mid: 0, treble: 0, volume: 0, visual: 0 }); return; }
  analyser.getByteFrequencyData(frequencyData);
  const bins = frequencyData.length;
  audioStats.bass = avg(1, Math.floor(bins * .055));
  audioStats.mid = avg(Math.floor(bins * .055), Math.floor(bins * .28));
  audioStats.treble = avg(Math.floor(bins * .28), Math.floor(bins * .72));
  audioStats.volume = (audioStats.bass * .45 + audioStats.mid * .35 + audioStats.treble * .2);
  let active = 0; for (let i = 0; i < bins; i += 8) active += frequencyData[i] > 25; audioStats.visual = active / (bins / 8);
}
function renderParticles(time) {
  const speed = .14 + audioStats.volume * 1.6, sizeBoost = 1 + audioStats.bass * 2.6;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    const x = ((p.x + Math.sin(time * .00022 * speed + p.seed) * .03) % 1) * width;
    const y = ((p.y + time * .000012 * speed * p.z) % 1) * height;
    const size = (.45 + p.z * 1.35) * sizeBoost;
    ctx.fillStyle = `hsla(${hue + p.seed * .32}, 95%, 72%, ${.08 + p.z * .32})`;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
  } ctx.restore();
}
function renderOrbit(time) { const cx = width / 2, cy = height / 2, bars = 150, radius = Math.min(width, height) * .17; ctx.save(); ctx.translate(cx, cy); ctx.rotate(time * .00008); ctx.lineCap = 'round'; for (let i = 0; i < bars; i++) { const v = frequencyData ? frequencyData[Math.floor(i * frequencyData.length / bars)] / 255 : 0; const a = i / bars * Math.PI * 2; const length = 5 + v * (38 + audioStats.bass * 80); ctx.strokeStyle = `hsla(${hue + i * .7}, 100%, 70%, ${.18 + v * .7})`; ctx.lineWidth = 1.2 + v * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius); ctx.lineTo(Math.cos(a) * (radius + length), Math.sin(a) * (radius + length)); ctx.stroke(); } ctx.restore(); }
function renderWaves() { if (!frequencyData) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let row = 0; row < 3; row++) { ctx.beginPath(); const y0 = height * (.32 + row * .18); for (let x = 0; x <= width; x += 5) { const i = Math.floor(x / width * frequencyData.length); const v = frequencyData[i] / 255; const y = y0 + (v - .2) * (70 + audioStats.volume * 90); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = `hsla(${hue + row * 52}, 100%, 70%, .55)`; ctx.lineWidth = 1.4; ctx.stroke(); } ctx.restore(); }
function renderLines() { if (!frequencyData) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const step = Math.max(5, Math.floor(width / 130)); for (let x = 0; x < width; x += step) { const v = frequencyData[Math.floor(x / width * frequencyData.length)] / 255; const h = v * height * .55; ctx.strokeStyle = `hsla(${hue + x / width * 100}, 100%, 70%, ${.15 + v * .75})`; ctx.lineWidth = Math.max(1, step - 2); ctx.beginPath(); ctx.moveTo(x, height / 2 - h / 2); ctx.lineTo(x, height / 2 + h / 2); ctx.stroke(); } ctx.restore(); }
function renderRays(time) { if (!frequencyData) return; const cx = width / 2, cy = height / 2, n = 90; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-time * .00004); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const v = frequencyData[Math.floor(i / n * frequencyData.length)] / 255; const a = i / n * Math.PI * 2; const r = Math.max(width, height) * (.1 + v * .52); ctx.strokeStyle = `hsla(${hue + i * 2}, 100%, 70%, ${v * .48})`; ctx.lineWidth = 1 + v * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); } ctx.restore(); }
function draw(time) { requestAnimationFrame(draw); getAudioData(); hue = (hue + .07 + audioStats.mid * .65) % 360; ctx.clearRect(0, 0, width, height); renderParticles(time); if (mode === 0) renderOrbit(time); else if (mode === 1) renderWaves(); else if (mode === 3) renderLines(); else if (mode === 4) renderRays(time); // mode 2 intentionally foregrounds particles
  ui.root.style.setProperty('--accent', hue.toFixed(0)); ui.root.style.setProperty('--energy', audioStats.volume.toFixed(3)); ui.root.style.setProperty('--bass', audioStats.bass.toFixed(3));
  const vals = [audioStats.visual, audioStats.bass, audioStats.volume]; vals.forEach((v, i) => { const n = Math.round(v * 100); ui.values[i].textContent = String(n).padStart(2, '0'); ui.lines[i].style.width = `${n}%`; });
}
ui.file.addEventListener('change', event => { const file = event.target.files[0]; if (!file) return; setupAudio(); if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = URL.createObjectURL(file); audio.src = objectUrl; audio.load(); ui.title.textContent = file.name.replace(/\.[^/.]+$/, ''); ui.track.textContent = 'Сигнал получен — нажмите «Включить»'; ui.play.disabled = false; ui.status.textContent = 'ТРЕК ЗАГРУЖЕН'; });
ui.play.addEventListener('click', async () => { setupAudio(); if (audioContext.state === 'suspended') await audioContext.resume(); if (audio.paused) await audio.play(); else audio.pause(); });
audio.addEventListener('play', () => { document.body.classList.add('is-playing'); ui.status.textContent = 'АНАЛИЗ В РЕАЛЬНОМ ВРЕМЕНИ'; });
audio.addEventListener('pause', () => { document.body.classList.remove('is-playing'); if (audio.src) ui.status.textContent = 'НА ПАУЗЕ'; });
audio.addEventListener('loadedmetadata', () => ui.duration.textContent = formatTime(audio.duration));
audio.addEventListener('timeupdate', () => { const p = audio.duration ? audio.currentTime / audio.duration * 100 : 0; ui.progress.value = p; setRange(ui.progress, p); ui.current.textContent = formatTime(audio.currentTime); });
audio.addEventListener('ended', () => { ui.progress.value = 0; setRange(ui.progress, 0); });
ui.progress.addEventListener('input', () => { if (audio.duration) audio.currentTime = ui.progress.value / 100 * audio.duration; setRange(ui.progress, ui.progress.value); });
ui.volume.addEventListener('input', () => { audio.volume = ui.volume.value; setRange(ui.volume, ui.volume.value * 100); });
ui.modeButton.addEventListener('click', () => { mode = (mode + 1) % modes.length; ui.modeName.textContent = modes[mode]; });
window.addEventListener('pointermove', e => { ui.root.style.setProperty('--x', `${e.clientX}px`); ui.root.style.setProperty('--y', `${e.clientY}px`); }, { passive: true });
window.addEventListener('resize', resize, { passive: true });
window.addEventListener('beforeunload', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
resize(); setRange(ui.volume, 80); requestAnimationFrame(draw); window.addEventListener('load', () => setTimeout(() => document.getElementById('loader').classList.add('hide'), 520));
