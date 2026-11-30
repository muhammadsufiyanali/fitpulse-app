/* FitPulse: interactive app prototype */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const phone = $('#phone');

/* ---------- Clock & date ---------- */
function tick() {
    const d = new Date();
    $('#clock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');
    $('#today').textContent = d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
}
tick(); setInterval(tick, 30000);

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- Activity rings ---------- */
function drawRings() {
    $$('.ring').forEach(r => {
        const len = 2 * Math.PI * r.getAttribute('r');
        r.style.strokeDasharray = len;
        r.style.strokeDashoffset = len;
        requestAnimationFrame(() => requestAnimationFrame(() => { r.style.strokeDashoffset = len * (1 - +r.dataset.p); }));
    });
}
drawRings();

/* ---------- Navigation ---------- */
function go(name) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
    $$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.go === name));
    if (name === 'home') drawRings();
    if (name === 'stats') drawChart(currentRange);
}
document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) go(g.dataset.go);
});

/* ---------- Live widgets ---------- */
let water = 5;
$('#add-water').addEventListener('click', () => {
    if (water >= 8) return toast('Daily water goal reached 💧');
    water++; $('#water').textContent = water;
    toast(water === 8 ? 'Goal complete! Great job 🎉' : 'Glass added 💧');
});
let steps = 7842;
setInterval(() => {
    steps += Math.floor(Math.random() * 6);
    $('#steps').textContent = steps.toLocaleString();
    $('#bpm').textContent = 68 + Math.floor(Math.random() * 10);
}, 2200);

/* ---------- Workouts ---------- */
const WORKOUTS = [
    { title: 'Full Body Burn', cat: 'Strength', min: 25, kcal: 310, lvl: 'Medium', icon: 'fa-dumbbell', color: '#7C5CFF',
      ex: ['Jumping Jacks', 'Push-ups', 'Squats', 'Lunges', 'Plank', 'Burpees'] },
    { title: 'Morning HIIT', cat: 'Cardio', min: 15, kcal: 220, lvl: 'Hard', icon: 'fa-bolt', color: '#FF5C8A',
      ex: ['High Knees', 'Mountain Climbers', 'Skaters', 'Burpees'] },
    { title: 'Sunrise Flow', cat: 'Yoga', min: 20, kcal: 120, lvl: 'Easy', icon: 'fa-spa', color: '#2DD4BF',
      ex: ['Sun Salutation', 'Warrior II', 'Tree Pose', 'Child Pose'] },
    { title: 'Core Crusher', cat: 'Strength', min: 12, kcal: 140, lvl: 'Medium', icon: 'fa-fire', color: '#F59E0B',
      ex: ['Crunches', 'Leg Raises', 'Russian Twists', 'Plank'] },
    { title: 'Evening Run', cat: 'Cardio', min: 30, kcal: 360, lvl: 'Medium', icon: 'fa-person-running', color: '#3B82F6',
      ex: ['Warm-up Walk', 'Steady Run', 'Sprint Intervals', 'Cool Down'] },
    { title: 'Deep Stretch', cat: 'Yoga', min: 18, kcal: 90, lvl: 'Easy', icon: 'fa-leaf', color: '#22C55E',
      ex: ['Neck Rolls', 'Forward Fold', 'Pigeon Pose', 'Savasana'] }
];
function renderWorkouts(filter = 'All') {
    $('#w-list').innerHTML = WORKOUTS.map((w, i) => (filter === 'All' || w.cat === filter) ? `
        <div class="w-item" data-start="${i}" style="animation-delay:${i * 50}ms">
            <div class="w-thumb" style="background:${w.color}"><i class="fa-solid ${w.icon}"></i></div>
            <div><h4>${w.title}</h4><p>${w.cat} · ${w.min} min · ${w.kcal} kcal</p></div>
            <span class="lvl">${w.lvl}</span>
        </div>` : '').join('');
}
renderWorkouts();
$('#w-chips').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    $$('#w-chips .chip').forEach(x => x.classList.toggle('active', x === c));
    renderWorkouts(c.dataset.f);
});

/* ---------- Workout session ---------- */
const EX_SECONDS = 40;
const ring = $('#t-ring');
const RING_LEN = 2 * Math.PI * 88;
ring.style.strokeDasharray = RING_LEN;
let session = null;

function openSession(idx) {
    const w = WORKOUTS[idx];
    session = { w, i: 0, left: EX_SECONDS, playing: true, timer: null };
    $('#s-cat').textContent = `${w.cat} · ${w.min} min`;
    $('#s-title').textContent = w.title;
    $('#session').classList.add('open');
    $('#session').setAttribute('aria-hidden', 'false');
    renderSession();
    startTimer();
}
function renderSession() {
    const { w, i, left } = session;
    $('#t-ex').textContent = w.ex[i];
    $('#t-time').textContent = `00:${String(left).padStart(2, '0')}`;
    ring.style.strokeDashoffset = RING_LEN * (1 - left / EX_SECONDS);
    $('#s-progress').innerHTML = w.ex.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    $('#s-play').innerHTML = `<i class="fa-solid ${session.playing ? 'fa-pause' : 'fa-play'}"></i>`;
}
function startTimer() {
    clearInterval(session.timer);
    session.timer = setInterval(() => {
        if (!session.playing) return;
        session.left--;
        if (session.left < 0) return step(1);
        renderSession();
    }, 1000);
}
function step(dir) {
    const n = session.i + dir;
    if (n >= session.w.ex.length) { closeSession(); toast(`${session.w.title} complete! 🔥`); return; }
    session.i = Math.max(0, n); session.left = EX_SECONDS; renderSession();
}
function closeSession() {
    if (session) clearInterval(session.timer);
    $('#session').classList.remove('open');
    $('#session').setAttribute('aria-hidden', 'true');
}
document.addEventListener('click', e => {
    const s = e.target.closest('[data-start]');
    if (s) openSession(+s.dataset.start);
});
$('#s-play').addEventListener('click', () => { session.playing = !session.playing; renderSession(); });
$('#s-next').addEventListener('click', () => step(1));
$('#s-prev').addEventListener('click', () => step(-1));
$('#session-close').addEventListener('click', closeSession);

/* ---------- Stats chart ---------- */
const DATA = {
    week: { labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], values: [420, 380, 510, 290, 560, 610, 470] },
    month: { labels: ['W1', 'W2', 'W3', 'W4'], values: [2650, 2980, 3120, 3240] }
};
let currentRange = 'week';
function drawChart(range) {
    const { labels, values } = DATA[range];
    const max = Math.max(...values);
    const todayIdx = range === 'week' ? (new Date().getDay() + 6) % 7 : labels.length - 1;
    $('#chart').innerHTML = labels.map((l, i) => `<div class="col${i === todayIdx ? ' today' : ''}"><i data-v="${values[i]} kcal"></i><span>${l}</span></div>`).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => {
        $$('#chart .col i').forEach((b, i) => { b.style.height = (values[i] / max * 100) + '%'; });
    }));
    const total = range === 'week' ? values.reduce((a, b) => a + b, 0) : values[values.length - 1];
    $('#chart-total').textContent = total.toLocaleString() + ' kcal';
}
$('#segment').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#segment button').forEach(x => x.classList.toggle('active', x === b));
    currentRange = b.dataset.range; drawChart(currentRange);
});

/* ---------- Profile ---------- */
$('#goal').addEventListener('input', e => { $('#goal-val').textContent = (+e.target.value).toLocaleString(); });
$('#dark').addEventListener('change', e => { phone.classList.toggle('dark', e.target.checked); toast(e.target.checked ? 'Dark mode on 🌙' : 'Light mode on ☀️'); });
