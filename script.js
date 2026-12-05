// const API_URL = 'http://127.0.0.1:8000/predict';
const API_URL = 'https://mental-health-score-0t83.onrender.com';
const form = document.getElementById('form');
const submitBtn = document.getElementById('submit');
const label = document.getElementById('label');
const errorBox = document.getElementById('error');
const resultCard = document.getElementById('result');
const scoreEl = document.getElementById('score');

// Field names match the StudentData model exactly. 'int' / 'float' fields are sent as numbers.
const NUMBERS = {
  age: 'int', avg_daily_usage_hours: 'float', daily_unlocks: 'int',
  study_hours: 'float', physical_activity_hours: 'float', sleep_hours_per_night: 'float'
};

function showError(msg) { errorBox.textContent = msg; errorBox.hidden = false; }
function clearError() { errorBox.hidden = true; form.querySelectorAll('.bad').forEach(e => e.classList.remove('bad')); }

function buildPayload() {
  const data = {}, problems = [];
  for (const el of form.elements) {
    if (!el.name) continue;
    const raw = el.value.trim();
    if (raw === '') { problems.push(el); continue; }
    if (NUMBERS[el.name]) {
      const n = Number(raw);
      const bad = Number.isNaN(n) || n < +el.min || (el.max && n > +el.max) || (NUMBERS[el.name] === 'int' && !Number.isInteger(n));
      if (bad) { problems.push(el); continue; }
      data[el.name] = n;
    } else data[el.name] = raw;
  }
  problems.forEach(el => el.classList.add('bad'));
  return { data, problems };
}

function setLoading(on) {
  submitBtn.disabled = on;
  submitBtn.classList.toggle('loading', on);
  label.textContent = on ? 'Predicting…' : 'Predict score';
}

function animateScore(target) {
  const start = performance.now(), dur = 1000;
  (function frame(t) {
    const p = Math.min((t - start) / dur, 1);
    scoreEl.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(2);
    if (p < 1) requestAnimationFrame(frame); else scoreEl.textContent = target.toFixed(2);
  })(start);
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  clearError();
  const { data, problems } = buildPayload();
  if (problems.length) {
    showError('Please fill every field with a valid value (highlighted in red).');
    problems[0].focus();
    return;
  }
  setLoading(true);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const body = await res.json().catch(() => null);

    if (res.status === 422 && body && Array.isArray(body.detail)) {
      showError('Invalid input: ' + body.detail.map(d => `${d.loc[d.loc.length - 1]} – ${d.msg}`).join('; '));
    } else if (!res.ok) {
      showError(`Server error (${res.status}). Check the uvicorn terminal for details.`);
    } else if (typeof body?.predicted_mental_health_Score !== 'number') {
      showError('The API response did not contain predicted_mental_health_Score.');
    } else {
      form.hidden = true;
      resultCard.hidden = false;
      animateScore(body.predicted_mental_health_Score);
    }
  } catch {
    showError('Cannot reach the API at http://127.0.0.1:8000. Make sure uvicorn is running.');
  } finally {
    setLoading(false);
  }
});

document.getElementById('again').addEventListener('click', () => {
  resultCard.hidden = true;
  form.hidden = false;
  form.reset();
});
