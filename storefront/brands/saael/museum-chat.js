import { Vector3 } from './three.module.min.js';

export const speechLifetime = 12000;
const clean = text => text.replace(/[\u202a-\u202e\u2066-\u2069\u200b\u200e\u200f]/g,'')
  .replace(/[\s\p{Cc}]+/gu,' ').trim();

export function museumChat({ $, signal, guests, camera, reset, closeList, send }) {
  const dialog = $('dialog');
  const style = document.createElement('style');
  style.textContent = `
    #chatToggle{display:flex;align-items:center;gap:7px;position:relative}
    #chatToggle[aria-expanded=true]{background:#ffdf9c;color:#102533}
    #unread{position:absolute;top:-6px;right:-4px;background:#ffdc8d;color:#102533;border-radius:14px;padding:3px 6px;font:bold 12px Arial;box-shadow:0 0 0 2px #102533}
    #chat{width:min(348px,calc(100% - 24px));padding:0;height:min(420px,calc(100dvh - 210px));overflow:hidden}
    #chat:not([hidden]){display:flex;flex-direction:column}
    #chat h3{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 0;margin:0}
    #chatClose{width:34px;height:34px;padding:0;font-size:20px}
    #chatNote{font-size:13px;color:#c3d8dd;margin:6px 14px 10px}
    #messages{flex:1;overflow:auto;overscroll-behavior:contain;border-block:1px solid #ffdf9c33;padding:12px 14px;user-select:text;font-size:14px;line-height:1.38}
    #messages:empty::before{content:"Say hello to the other visitors.";color:#c3d8dd;display:block;text-align:center;margin:16px 0}
    .line{display:flex;align-items:flex-start;gap:10px}
    .line+.line{margin-top:14px}
    .line .portrait{margin-top:6px}
    .line>div{flex:1;min-width:0;overflow-wrap:anywhere}
    .line bdi{font-weight:bold;color:color-mix(in srgb,var(--cloak) 72%,white)}
    .line p{margin:3px 0 0}
    .line button{float:right;color:#c3d8dd;font-size:12px;border:none;background:none;padding:3px 0 3px 10px;text-decoration:underline}
    .line.muted p{font-style:italic;color:#aec0ca}
    #chat form{display:flex;gap:8px;padding:12px}
    #chat input{user-select:text;min-width:0;flex:1;background:#061925;border:1px solid #9fb5bb77;color:#fff;font:16px Arial;border-radius:18px;padding:11px 12px}
    #chat input::placeholder{color:#b1c6cf}
    #send{color:#102533;background:#ffdf9c;font-weight:bold}
    #send:disabled{opacity:.55;cursor:default}
    #chatStatus:not(:empty){color:#ffdf9c;padding:0 14px 12px;font-size:13px}
    #speech{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    .speech{position:absolute;left:0;top:0;width:max-content;max-width:min(244px,68vw);padding:10px 14px;background:#fff7e6;color:#112936;border-radius:17px;box-shadow:0 3px 14px #00121f66;border:2px solid var(--cloak);font:500 15px/1.35 Arial;text-align:center;overflow-wrap:anywhere;transition:opacity .35s}
    .speech::after{content:"";position:absolute;left:var(--tail);bottom:-8px;width:12px;height:12px;border:solid var(--cloak);border-width:0 2px 2px 0;background:#fff7e6;transform:translateX(-50%) rotate(45deg)}
    @media(max-width:680px){
      #chatToggle{position:absolute;top:62px;right:12px;padding:11px 14px}
      #chat{inset:auto 12px max(12px,env(safe-area-inset-bottom)) auto;height:min(330px,44dvh)}
      dialog:has(#chat:not([hidden])) :is(footer,output){visibility:hidden}
    }
    @media(max-height:520px){
      #chat{inset:auto 12px 8px auto;height:calc(100dvh - 16px)}
      #chatNote{margin-block:4px}
      #chat form{padding:7px}
    }
    #chat.keyboard{top:var(--visible-top);bottom:auto;height:var(--available);max-height:none}
  `;
  dialog.getRootNode().append(style);
  $('#motion').insertAdjacentHTML('beforebegin',`
    <button id="chatToggle" aria-expanded="false" aria-controls="chat" title="Museum chat (/)">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 18H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-5 4Z"/><path d="M7 9h10M7 13h7"/></svg>
      Chat<span id="unread" hidden></span>
    </button>`);
  $('header').insertAdjacentHTML('beforebegin','<div id="speech" aria-hidden="true"></div>');
  $('section').insertAdjacentHTML('beforebegin',`
    <aside id="chat" aria-label="Museum chat" hidden>
      <h3>Museum chat<button id="chatClose" aria-label="Close chat">×</button></h3>
      <p id="chatNote">Everyone in the hall can see your messages.</p>
      <div id="messages" role="log" aria-label="Recent messages" aria-live="polite"></div>
      <form><input dir="auto" id="message" aria-label="Message everyone" autocomplete="off" placeholder="Say something…" maxlength="160" enterkeyhint="send"><button id="send" disabled>Send</button></form>
      <div id="chatStatus" role="status"></div>
    </aside>`);

  const panel = $('#chat'), toggle = $('#chatToggle'), input = $('#message'), submit = $('#send');
  const log = $('#messages'), badge = $('#unread'), status = $('#chatStatus');
  const bubbles = new Map(), muted = new Set(), seen = new Map();
  let online = false, busy = false, unread = 0, cooldown;
  function scroll() { log.scrollTop = log.scrollHeight; }
  function fitKeyboard() {
    const view = window.visualViewport;
    if (!view || panel.hidden) return;
    const keyboard = dialog.clientHeight - view.height > 100 && view.scale === 1;
    panel.classList.toggle('keyboard',keyboard);
    if (keyboard) {
      const height = Math.min(330,view.height-16);
      panel.style.setProperty('--visible-top',view.offsetTop+view.height-height-8+'px');
      panel.style.setProperty('--available',height+'px');
      scroll();
    }
  }
  window.visualViewport?.addEventListener('resize',fitKeyboard,{signal});
  window.visualViewport?.addEventListener('scroll',fitKeyboard,{signal});
  function open(show) {
    panel.hidden = !show;
    toggle.setAttribute('aria-expanded',String(show));
    if (show) {
      closeList();
      reset();
      unread = 0;
      badge.hidden = true;
      fitKeyboard();
      scroll();
      input.focus({preventScroll:true});
    } else if (panel.contains(dialog.getRootNode().activeElement)) {
      toggle.focus({preventScroll:true});
    }
  }
  toggle.onclick = () => open(panel.hidden);
  $('#chatClose').onclick = () => open(false);
  function controls() {
    submit.disabled = !online || busy || !clean(input.value);
    if (!online) status.textContent = 'Waiting for a connection…';
  }
  input.oninput = () => { status.textContent = ''; controls(); };
  $('#chat form').onsubmit = async event => {
    event.preventDefault();
    const text = clean(input.value);
    if (!text || busy || !online) return;
    const original = input.value;
    busy = true;
    controls();
    input.focus({preventScroll:true});
    status.textContent = 'Sending…';
    try {
      const look = await send(text);
      if (signal.aborted) return;
      append(null, look, text);
      if (input.value === original) input.value = '';
      status.textContent = '';
    } catch {
      status.textContent = 'Message not sent. Try again in a moment.';
    } finally {
      if (!signal.aborted) cooldown = setTimeout(() => { busy = false; controls(); }, 1250);
    }
  };
  function removeBubble(id) {
    const current = bubbles.get(id);
    if (!current) return;
    clearTimeout(current.fade);
    clearTimeout(current.end);
    current.el.remove();
    bubbles.delete(id);
  }
  function append(id, look, text) {
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    const row = document.createElement('div');
    row.className = 'line';
    row.style.setProperty('--cloak',look.color);
    const portrait = document.createElement('span');
    portrait.className = 'portrait';
    portrait.dataset.hat = look.hat;
    const body = document.createElement('div'), name = document.createElement('bdi'), message = document.createElement('p');
    name.textContent = id ? look.name : 'You';
    message.dir = 'auto';
    message.textContent = text;
    if (id) {
      row.dataset.sender = id;
      const mute = document.createElement('button');
      mute.textContent = 'Mute';
      mute.onclick = () => {
        if (muted.has(id)) muted.delete(id);
        else { muted.add(id); removeBubble(id); }
        for (const item of log.children) {
          if (item.dataset.sender !== id) continue;
          item.classList.toggle('muted',muted.has(id));
          item.querySelector('button').textContent = muted.has(id) ? 'Unmute' : 'Mute';
          if (muted.has(id)) item.querySelector('p').textContent = 'Message hidden';
        }
      };
      body.append(mute);
    }
    body.append(name,message);
    row.append(portrait,body);
    log.append(row);
    if (log.childElementCount > 50) log.firstElementChild.remove();
    if (!id || nearBottom) scroll();
    if (id && panel.hidden) {
      badge.hidden = false;
      badge.textContent = ++unread > 99 ? '99+' : unread;
    }
  }
  function receive(id, speech, now) {
    if (!speech) return removeBubble(id);
    if (seen.get(id) === speech.at) return;
    seen.set(id,speech.at);
    const remaining = Math.min(speechLifetime, speechLifetime - (now - speech.at));
    const text = clean(speech.text);
    if (muted.has(id) || remaining <= 0 || !text) return;
    const {look} = guests.get(id);
    append(id,look,text);
    removeBubble(id);
    const el = document.createElement('div');
    el.className = 'speech';
    el.dir = 'auto';
    el.textContent = text;
    el.style.setProperty('--cloak',look.color);
    el.style.visibility = 'hidden';
    $('#speech').append(el);
    bubbles.set(id,{
      el,
      fade:setTimeout(()=>el.style.opacity='0',Math.max(0,remaining-350)),
      end:setTimeout(()=>removeBubble(id),remaining)
    });
  }

  const point = new Vector3();
  function project() {
    if (!bubbles.size) return;
    const width = dialog.clientWidth, height = dialog.clientHeight;
    const placed = [];
    for (const [id,{el}] of bubbles) {
      const guest = guests.get(id);
      if (!guest) { removeBubble(id); continue; }
      // Project the top of the billboard into the same CSS pixel space as the hall.
      guest.tag.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse);
      point.y += guest.tag.scale.y / 2;
      point.applyMatrix4(camera.projectionMatrix);
      if (!guest.body.visible || point.z < -1 || point.z > 1 || Math.abs(point.x)>1 || Math.abs(point.y)>1) {
        el.style.visibility = 'hidden';
        continue;
      }
      const anchor = (point.x+1)*width/2;
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = Math.max(6,Math.min(width-w-6,anchor-w/2));
      let y = (1-point.y)*height/2 - h - 13;
      for (const other of placed) {
        if (x+w>other.x && x<other.right && y+h>other.y && y<other.bottom) y=other.y-h-12;
      }
      y = Math.max(5,y);
      placed.push({x,y,right:x+w,bottom:y+h});
      el.style.visibility = 'visible';
      el.style.setProperty('--tail',Math.max(17,Math.min(w-17,anchor-x))+'px');
      el.style.transform = 'translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
    }
  }
  signal.addEventListener('abort', () => {
    clearTimeout(cooldown);
    for (const id of bubbles.keys()) removeBubble(id);
  },{once:true});
  controls();
  return {
    open, receive, project,
    get active() { return !panel.hidden; },
    connected(value) {
      online = value;
      if (value) status.textContent = '';
      controls();
    }
  };
}
