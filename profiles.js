const API = 'https://galactic-sprint-hub.base44.app/api/public-routes/player';
const SAVE_KEY = 'brick-rush.circuit.v2';
const TOKEN_KEY = 'brickrush.token';
const ME_KEY = 'brickrush.me';

async function call(payload) {
  const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: res.status });
  return data;
}
const readMe = () => { try { return JSON.parse(localStorage.getItem(ME_KEY)); } catch { return null; } };

let lastSent = localStorage.getItem(SAVE_KEY);
async function pushSave() {
  const token = localStorage.getItem(TOKEN_KEY);
  const data = localStorage.getItem(SAVE_KEY);
  if (!token || !data || data === lastSent) return;
  try { await call({ action: 'save', token, data }); lastSent = data; } catch (e) { if (e.status === 401) forget(); }
}
function forget() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ME_KEY);
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}
async function logout() { await pushSave(); forget(); }

function startSession(result) {
  localStorage.setItem(TOKEN_KEY, result.token);
  localStorage.setItem(ME_KEY, JSON.stringify({ name: result.username, pic: result.pic }));
  if (result.save) localStorage.setItem(SAVE_KEY, result.save); else localStorage.removeItem(SAVE_KEY);
  location.reload();
}

// Runs before the game starts: pull this account's cloud save.
async function restore() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  try {
    const r = await call({ action: 'load', token });
    localStorage.setItem(ME_KEY, JSON.stringify({ name: r.username, pic: r.pic }));
    if (r.save) localStorage.setItem(SAVE_KEY, r.save);
    lastSent = localStorage.getItem(SAVE_KEY);
  } catch (e) { if (e.status === 401) { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ME_KEY); localStorage.removeItem(SAVE_KEY); } }
}
export const ready = restore();

setInterval(pushSave, 3000);
document.addEventListener('visibilitychange', () => { if (document.hidden) pushSave(); });

const style = document.createElement('style');
style.textContent = `
.mm-landing{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center;padding:24px 24px 6vh;color:#fff;font-family:"Segoe UI",Arial,sans-serif;background:linear-gradient(0deg,#0a2a5ccc,transparent 40%),url(https://base44.app/api/apps/6b21069bf387a902454a6b43/files/mp/public/6b21069bf387a902454a6b43/faeb65aef405f7785d68e86cdf369d20_brick-run-cover.png) center top/cover no-repeat #1d8fe8}
.mm-landing .mm-btn{height:60px!important;padding:0 52px!important;font-size:22px!important;box-shadow:0 6px 18px #0006}
.mm-landing .mm-small{color:#fff;text-shadow:0 1px 4px #000a}
.mm-emojis{font-size:28px;letter-spacing:14px;margin-bottom:6px}
.mm-landing h1{margin:0 0 14px;font-size:clamp(44px,8vw,72px);font-weight:800;background:linear-gradient(90deg,#ff8a00,#ffb800);-webkit-background-clip:text;background-clip:text;color:transparent}
.mm-landing p{margin:6px 0;max-width:460px;font-size:18px;line-height:1.4;font-weight:400}
.mm-btns{display:flex;gap:16px;margin:28px 0 20px;flex-wrap:wrap;justify-content:center}
.mm-btn{height:46px;padding:0 26px;border-radius:9px;border:2px solid #ff8a00;font:700 16px "Segoe UI",Arial,sans-serif;cursor:pointer}
.mm-btn.fill{background:linear-gradient(180deg,#ffb020,#ff8a00);color:#fff}
.mm-btn.dark{background:#fff;color:#e06a00}
.mm-small{font-size:12px!important;color:#9a6a2a}
.mm-overlay{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:#4a2a0599;backdrop-filter:blur(3px);font-family:"Segoe UI",Arial,sans-serif}
.mm-modal{position:relative;width:min(100%,400px);max-height:100%;overflow:auto;padding:22px;border-radius:16px;background:#fff;border:2px solid #ffc15a;color:#3a2205}
.mm-close{position:absolute;top:10px;right:10px;width:32px;height:32px;border:0;border-radius:8px;background:#fff1d6;color:#9a5a00;cursor:pointer}
.mm-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin:30px 0 16px;border-radius:10px;background:#fff1d6}
.mm-tabs button{height:34px;border:0;border-radius:7px;background:transparent;color:#9a5a00;font:700 13px "Segoe UI",Arial,sans-serif;cursor:pointer}
.mm-tabs button.on{background:linear-gradient(180deg,#ffb020,#ff8a00);color:#fff}
.mm-pic{display:block;width:76px;height:76px;margin:0 auto 6px;border-radius:12px;object-fit:cover;background:#e0e0e0}
.mm-pick{display:block;margin:0 auto 14px;border:0;background:none;color:#e06a00;font:600 13px "Segoe UI",Arial,sans-serif;cursor:pointer}
.mm-modal label{display:block;margin:10px 0 5px;text-align:center;font-size:13px;font-weight:700}
.mm-modal label small{font-weight:400;color:#9a6a2a}
.mm-modal input[type=text],.mm-modal input[type=password],.mm-modal input[type=email]{width:100%;height:40px;padding:0 12px;border-radius:8px;border:1px solid #ffd08a;background:#fffaf0;color:#3a2205;font:400 14px "Segoe UI",Arial,sans-serif}
.mm-modal input:focus{outline:2px solid #ff8a00;border-color:transparent}
.mm-bars{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}
.mm-bars i{height:4px;border-radius:3px;background:#f3e2c4}
.mm-strength{margin:5px 0 0;text-align:center;font-size:11px;min-height:14px}
.mm-error{margin:10px 0 0;text-align:center;color:#d93025;font-size:13px;min-height:16px}
.mm-submit{width:100%;height:44px;margin-top:8px;border:0;border-radius:9px;background:linear-gradient(180deg,#ffb020,#ff8a00);color:#fff;font:700 15px "Segoe UI",Arial,sans-serif;cursor:pointer}
.mm-submit:disabled{opacity:.6;cursor:default}
.mm-note{margin:12px 0 0;text-align:center;font-size:11px;color:#9a6a2a}
.player-chip{position:fixed;z-index:8;top:20px;right:calc(clamp(18px,4.1vw,76px) + 118px);display:flex;align-items:center;gap:8px;height:43px;padding:0 12px;border-radius:10px;border:1px solid #ffffff90;background:#d9620ac7;color:#fff;font:800 12px "Trebuchet MS",Arial,sans-serif}
.player-chip img{width:26px;height:26px;border-radius:6px;object-fit:cover}
.player-chip span{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffe066}
.player-chip button{border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
body:has(#game[data-view="race"]) .player-chip,body:has(.shop:not([hidden])) .player-chip{display:none}
@media (max-width:540px){.player-chip{top:68px;right:13px;height:34px}.player-chip span{display:none}}`;
document.head.append(style);

const AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 76"><rect width="76" height="76" fill="#e0e0e0"/><circle cx="38" cy="30" r="13" fill="#9a9a9a"/><path d="M12 76c2-18 14-26 26-26s24 8 26 26z" fill="#9a9a9a"/></svg>');

function strength(pw) {
  let s = 0;
  if (pw.length >= 4) s++;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  if (pw.length < 4) return { n: pw ? 1 : 0, label: pw ? 'Too short' : '', color: '#e5534b' };
  const n = Math.max(s, 1);
  return { n, label: ['', 'Weak', 'Okay', 'Good', 'Strong'][n], color: ['', '#e5534b', '#e0a43b', '#7bc96f', '#3ecf8e'][n] };
}

function openModal(startTab) {
  let tab = startTab, pic = '';
  const overlay = document.createElement('div');
  overlay.className = 'mm-overlay';
  overlay.innerHTML = `<div class="mm-modal" role="dialog" aria-modal="true">
    <button class="mm-close" type="button" aria-label="Close">✕</button>
    <div class="mm-tabs"><button type="button" data-tab="create">✨ Create Account</button><button type="button" data-tab="login">🔑 Log In</button></div>
    <form autocomplete="off">
      <div class="mm-only-create"><img class="mm-pic" alt="" src="${AVATAR}"><button type="button" class="mm-pick">⬆ Choose Profile Picture</button><input type="file" accept="image/*" hidden></div>
      <label>Username *</label><input type="text" name="u" maxlength="20" placeholder="CoolRacer99" required>
      <label>Password * <small class="mm-only-create">(4–16 characters)</small></label><input type="password" name="p" maxlength="16" required>
      <div class="mm-only-create"><div class="mm-bars"><i></i><i></i><i></i><i></i></div><div class="mm-strength"></div>
      <label>Email <small>(optional)</small></label><input type="email" name="e" placeholder="you@example.com"></div>
      <div class="mm-error" role="alert"></div>
      <button class="mm-submit" type="submit"></button>
      <p class="mm-note">Progress is saved to your account. Play on any device by logging in!</p>
    </form></div>`;
  document.body.append(overlay);
  const $ = s => overlay.querySelector(s);
  const form = $('form'), error = $('.mm-error'), submit = $('.mm-submit'), bars = [...overlay.querySelectorAll('.mm-bars i')];

  function render() {
    for (const b of overlay.querySelectorAll('.mm-tabs button')) b.classList.toggle('on', b.dataset.tab === tab);
    for (const el of overlay.querySelectorAll('.mm-only-create')) el.hidden = tab !== 'create';
    submit.textContent = tab === 'create' ? '🚀 Create Account' : '🔑 Log In';
    form.p.autocomplete = tab === 'create' ? 'new-password' : 'current-password';
    error.textContent = '';
  }
  overlay.querySelectorAll('.mm-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
  $('.mm-close').onclick = () => overlay.remove();
  overlay.addEventListener('mousedown', e => { if (e.target === overlay) overlay.remove(); });

  form.p.addEventListener('input', () => {
    const s = strength(form.p.value);
    bars.forEach((bar, i) => { bar.style.background = i < s.n ? s.color : '#f3e2c4'; });
    $('.mm-strength').textContent = s.label;
    $('.mm-strength').style.color = s.color;
  });

  $('.mm-pick').onclick = () => $('input[type=file]').click();
  $('input[type=file]').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const side = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 96, 96);
      pic = c.toDataURL('image/jpeg', 0.8);
      $('.mm-pic').src = pic;
    };
    img.src = URL.createObjectURL(file);
  };

  form.onsubmit = async e => {
    e.preventDefault();
    const username = form.u.value.trim(), password = form.p.value;
    if (!username) { error.textContent = 'Enter a username.'; return; }
    if (tab === 'create' && (password.length < 4 || password.length > 16)) { error.textContent = 'Password must be 4–16 characters.'; return; }
    submit.disabled = true;
    error.textContent = '';
    try {
      const payload = tab === 'create'
        ? { action: 'register', username, password, email: form.e.value.trim(), pic }
        : { action: 'login', username, password };
      startSession(await call(payload));
    } catch (err) {
      error.textContent = err.status ? err.message : 'Could not reach the server. Check your connection and try again.';
      submit.disabled = false;
    }
  };
  render();
  form.u.focus();
}

if (!localStorage.getItem(TOKEN_KEY)) {
  const landing = document.createElement('div');
  landing.className = 'mm-landing';
  landing.innerHTML = `<h1 hidden>Brick Run</h1>
    <div class="mm-btns"><button class="mm-btn fill" id="mm-signup" type="button">Sign Up</button><button class="mm-btn dark" id="mm-login" type="button">Log In</button></div>
    <p class="mm-small">Your journey to the finish line begins now</p>`;
  document.body.append(landing);
  landing.querySelector('#mm-signup').onclick = () => openModal('create');
  landing.querySelector('#mm-login').onclick = () => openModal('login');
} else {
  const me = readMe() || { name: 'Player', pic: '' };
  const chip = document.createElement('div');
  chip.className = 'player-chip';
  chip.innerHTML = '<img alt=""><span></span><button type="button">Log out</button>';
  chip.querySelector('img').src = me.pic || AVATAR;
  chip.querySelector('span').textContent = me.name;
  chip.querySelector('button').onclick = logout;
  document.body.append(chip);
}
