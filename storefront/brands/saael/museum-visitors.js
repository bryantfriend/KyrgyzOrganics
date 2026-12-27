import {profile, traveler} from './museum-avatar.js';
import {picker} from './museum-picker.js';
import {museumChat, speechLifetime} from './museum-chat.js';

export function visitors({scene, camera, $, signal, invalidate, position, arrive, find, reset}) {
  const guests = new Map();
  const button = $('#visitors'), list = $('#people'), rows = $('#roster');
  let look, state = 'Joining…', retry, say;
  const chat = museumChat({
    $, signal, guests, camera, reset, closeList:()=>open(false),
    async send(text) {
      const sender = look;
      await say(text);
      return sender;
    }
  });
  const editor = picker({
    root:button.getRootNode(), signal,
    save(value, initial) {
      look = value;
      drawList();
      if (initial) connect();
      button.focus({preventScroll:true});
      invalidate();
    },
    cancel(initial) {
      if (initial) $('dialog').close();
      else button.focus();
    }
  });
  function open(show) {
    if (show) chat.open(false);
    list.hidden = !show;
    button.setAttribute('aria-expanded', String(show));
  }
  button.onclick = () => open(list.hidden);
  $('#dismiss').onclick = () => { open(false); button.focus(); };
  function summary() {
    const text = state === 'Live' ? (guests.size + 1) + ' here' : state;
    $('#count').textContent = text;
    button.setAttribute('aria-label', 'Museum visitors · ' + text);
    $('#hint').textContent = state !== 'Live' ? 'Live visitors will appear when connected.' :
      guests.size ? 'Select a visitor to join them.' : 'You’re the first visitor here.';
  }
  function drawList() {
    rows.replaceChildren();
    for (const guest of [null, ...guests.values()]) {
      const { color, name, hat } = guest?.look || look;
      const row = document.createElement('button');
      row.className = 'person';
      row.style.setProperty('--cloak', color);
      const badge = document.createElement('span');
      badge.className = 'portrait';
      badge.dataset.hat = hat;
      const action = document.createElement('span');
      action.textContent = guest ? 'Find ↗' : 'You · Edit';
      const label = document.createElement('bdi');
      label.textContent = name;
      row.append(badge, label, action);
      if (guest) row.onclick = () => {
        find(guest.target, guest.heading);
        open(false);
        button.focus();
      };
      else {
        button.style.setProperty('--cloak', color);
        button.querySelector('.portrait').dataset.hat = hat;
        row.onclick = () => { reset(); open(false); editor.show(look); };
      }
      rows.append(row);
    }
    summary();
  }
  function roster(people, now) {
    let changed = false;
    const ids = new Set(people.map(([id]) => id));
    for (const [id, guest] of guests) {
      if (ids.has(id)) continue;
      guest.dispose();
      guests.delete(id);
      changed = true;
    }
    for (const [id, pose] of people) {
      let guest = guests.get(id);
      if (guest && (guest.name !== pose.name || guest.cloak !== pose.cloak || guest.hat !== pose.hat)) {
        guest.dispose();
        guest = null;
      }
      const added = !guest;
      if (added) {
        guest = traveler(profile(id,pose));
        guest.name = pose.name;
        guest.cloak = pose.cloak;
        guest.hat = pose.hat;
        scene.add(guest.body);
        guests.set(id, guest);
        changed = true;
      }
      guest.move(pose, added);
      chat.receive(id, pose.speech, now);
    }
    if (changed) drawList();
    invalidate();
  }
  function status(value) {
    if (value === state) return;
    state = value;
    chat.connected(state === 'Live');
    summary();
  }
  async function connect() {
    try {
      const { join } = await import('./museum-presence.js?v=chat1');
      if (!signal.aborted) say = await join({signal, position, arrive, roster, status, appearance:()=>look, speechLifetime});
    } catch {
      if (signal.aborted) return;
      status('Offline');
      retry = setTimeout(connect, 15000);
    }
  }
  editor.show();
  signal.addEventListener('abort', () => {
    clearTimeout(retry);
    guests.forEach(guest => guest.dispose());
    guests.clear();
  }, {once:true});
  return {
    get editing() { return editor.open; },
    chat,
    close() { open(false); chat.open(false); },
    frame(dt) {
      for (const guest of guests.values()) if (guest.frame(camera, dt)) invalidate();
    }
  };
}
