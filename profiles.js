const SAVE_KEY = 'brick-rush.circuit.v2';
const NAME_KEY = 'brickrush.player';
const PROFILE = name => 'brickrush.profile.' + name.toLowerCase();

const current = localStorage.getItem(NAME_KEY);
if (current) {
  const stored = localStorage.getItem(PROFILE(current));
  if (stored) localStorage.setItem(SAVE_KEY, stored);
  else localStorage.removeItem(SAVE_KEY);
}

function backup() {
  const name = localStorage.getItem(NAME_KEY);
  const data = localStorage.getItem(SAVE_KEY);
  if (name && data) localStorage.setItem(PROFILE(name), data);
}
setInterval(backup, 1500);
window.addEventListener('beforeunload', backup);

function switchTo(name) {
  backup();
  if (name) localStorage.setItem(NAME_KEY, name);
  else localStorage.removeItem(NAME_KEY);
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

const style = document.createElement('style');
style.textContent = `
.player-chip{position:fixed;z-index:8;top:20px;right:calc(clamp(18px,4.1vw,76px) + 118px);display:flex;align-items:center;gap:8px;height:43px;padding:0 12px;border-radius:10px;border:1px solid #f0f7fc50;background:#142434c7;color:#f9f4e5;font:800 12px "Trebuchet MS",Arial,sans-serif}
.player-chip span{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffca39}
.player-chip button{border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
body:has(#game[data-view="race"]) .player-chip,body:has(.shop:not([hidden])) .player-chip{display:none}
@media (max-width:540px){.player-chip{top:68px;right:13px;height:34px}.player-chip span{display:none}}`;
document.head.append(style);

const chip = document.createElement('div');
chip.className = 'player-chip';
const name = localStorage.getItem(NAME_KEY);
if (name) {
  chip.innerHTML = '<span></span><button type="button" id="p-switch">Switch player</button>';
  chip.querySelector('span').textContent = name;
  chip.querySelector('button').onclick = () => {
    const next = prompt('Enter a player name (leave empty to log out):', '');
    if (next !== null) switchTo(next.trim().slice(0, 20));
  };
} else {
  chip.innerHTML = '<button type="button">Sign in / Create player</button>';
  chip.querySelector('button').onclick = () => {
    const next = prompt('Choose a player name:', '');
    if (next && next.trim()) switchTo(next.trim().slice(0, 20));
  };
}
document.body.append(chip);
