import * as T from './three.module.min.js';
import { colors, hats, profile, cleanName, traveler } from './museum-avatar.js';

const key = 'saael.museum.look';
const randomId = () => String(Math.random());
const icons = [
  '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-12 12 12)"/>',
  '<path d="M4 17 2 7l6 4 4-7 4 7 6-4-2 10ZM5 20h14"/>',
  '<path d="M3 14 4 4l5 5q3-1 6 0l5-5 1 10q0 6-9 6t-9-6M9 13v2m6-2v2"/>',
  '<path d="M9 7C9 1 15 1 15 7 21 4 24 11 18 12 24 15 20 20 15 17 15 23 9 23 9 17 4 20 0 15 6 12 0 10 3 4 9 7Z"/><circle cx="12" cy="12" r="2"/>'
];

export function picker({root, signal, save, cancel}) {
  const style = document.createElement('style');
  style.textContent = `
  #picker{inset:0;margin:auto;width:min(670px,calc(100% - 24px));height:fit-content;max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border-radius:24px;border:1px solid #cfb17999;box-shadow:0 20px 64px #0007;background:#0c2432}
  #picker::backdrop{background:#051724a8;backdrop-filter:blur(5px)}
  #picker form{display:grid;grid-template-columns:42% 58%;position:relative}
  #picker .preview{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(ellipse at 50% 44%,#407176,#153e4b 54%,#102b3b);border-right:1px solid #ffdf9c30}
  #picker .stage{position:relative;display:grid;place-items:center;width:76%;aspect-ratio: .78;border-radius:120px 120px 12px 12px;border:1px solid #f6d59577;box-shadow:0 0 0 6px #153e4b,0 0 0 7px #f6d59544}
  #picker .stage::before,#picker .stage::after{content:"✦";position:absolute;color:#ffe2a1;left:10%;top:45%;font-size:20px}
  #picker .stage::after{left:auto;right:13%;top:25%;font-size:13px}
  #picker canvas{display:block;cursor:grab;width:100%;height:100%;position:absolute;inset:0}
  #picker canvas:active{cursor:grabbing}
  #picker .options{padding:30px;min-width:0}
  #picker h2{font:30px Georgia;margin:0 0 20px;color:#ffdf9c}
  #picker .legend{display:block;font:600 14px Arial;margin-bottom:8px}
  #picker small{display:block;font:13px/1.4 Arial;color:#c1d4dc}
  #picker .preview small{margin-top:6px}
  #picker input{font:16px Arial;color:white;width:100%;box-sizing:border-box;background:#071c29;border:1px solid #9fb5bb77;border-radius:12px;padding:12px 14px;margin-bottom:6px;user-select:text}
  #picker input::placeholder{color:#b1c6cf;opacity:1}
  #picker :is(input,button):focus-visible{outline:2px solid #ffe2a1;outline-offset:3px}
  #picker fieldset{border:0;padding:0;margin:18px 0 0;min-width:0}
  #picker legend{padding:0}
  #shade{color:#b7cfd6;font-weight:400;margin-left:6px}
  #swatches,#hats{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
  #picker .swatch{padding:4px;background:none;border:0;display:grid;place-items:center;min-width:0}
  .swatch::before{content:"";background:var(--shade);border-radius:50%;width:32px;height:32px;display:grid;place-items:center}
  #picker .swatch[aria-pressed=true]::before{content:"✓";color:#051724;font:bold 18px Arial;outline:2px solid #ffe2a1;outline-offset:2px}
  #hats{grid-template-columns:repeat(4,1fr);gap:8px}
  #hats button{padding:9px 2px;display:grid;justify-items:center;gap:4px;border-radius:12px;font:13px Arial;border-color:#99bbc155}
  #hats button[aria-pressed=true]{border-color:#ffdf9c;color:#ffdf9c;background:#433c2c}
  #apply{font-weight:bold;color:#102533;background:#ffdf9c;width:100%;margin-top:22px;padding:14px}
  #apply:hover{background:#ffedc8}
  #cancelLook{position:absolute;right:14px;top:14px;width:34px;height:34px;padding:0;font:22px Arial}
  @media(max-width:620px){
    #picker{width:min(388px,calc(100% - 20px));max-height:calc(100dvh - 20px)}
    #picker form{grid-template-columns:100%}
    #picker .preview{padding:14px 0 8px;gap:4px;border-right:none}
    #picker .stage{width:auto;height:clamp(120px,21dvh,184px);aspect-ratio:.78}
    #picker .options{padding:16px 20px 20px}
    #picker h2{font-size:26px;margin-bottom:14px}
    #picker fieldset{margin-top:13px}
    #apply{margin-top:16px}
  }
  @media(max-width:355px){#picker .options{padding:14px}#swatches{gap:2px}.swatch::before{width:28px;height:28px}}
  `;
  const modal = document.createElement('dialog');
  modal.id = 'picker';
  modal.setAttribute('aria-labelledby','pickerTitle');
  modal.innerHTML = `<form>
    <div class="preview"><div class="stage"></div><small>Drag to rotate</small></div>
    <div class="options">
      <h2 id="pickerTitle" tabindex="-1" autofocus>Your museum avatar</h2>
      <label class="legend" for="nickname">Display name</label>
      <input id="nickname" maxlength="20" autocomplete="off" spellcheck="false" dir="auto" aria-describedby="publicName">
      <small id="publicName">Other visitors will see this name.</small>
      <fieldset><legend class="legend">Cloak color <span id="shade"></span></legend><div id="swatches"></div></fieldset>
      <fieldset><legend class="legend">Headpiece</legend><div id="hats"></div></fieldset>
      <button type="submit" id="apply">Enter museum →</button>
    </div>
    <button type="button" id="cancelLook" aria-label="Cancel">×</button>
  </form>`;
  root.append(style,modal);
  const $ = s => modal.querySelector(s);
  const input = $('#nickname');
  let initial, draft, figure, renderer, angle, drag;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff3dc,0xd7eaff,2));
  const sun = new T.DirectionalLight(0xffefcf,2);
  sun.position.set(4,8,-3);
  scene.add(sun);
  const camera = new T.OrthographicCamera(-.91,.91,1.17,-1.17,.1,10);
  camera.position.set(0,1.8,-5);
  camera.lookAt(0,1,0);

  function render() {
    figure.body.rotation.y = angle;
    renderer.render(scene,camera);
  }
  function refresh() {
    figure?.dispose();
    figure = traveler(profile('',draft));
    figure.tag.visible = false;
    scene.add(figure.body);
    $('#shade').textContent = colors[draft.cloak][0];
    Array.from($('#swatches').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(draft.cloak===i)));
    Array.from($('#hats').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(draft.hat===hats[i])));
    render();
  }
  colors.forEach(([label,color],i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.title = label;
    button.setAttribute('aria-label',label);
    button.style.setProperty('--shade',color);
    button.onclick = () => { draft.cloak = i; refresh(); };
    $('#swatches').append(button);
  });
  hats.forEach((hat,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[i]}</svg>${hat}`;
    button.onclick = () => { draft.hat = hat; refresh(); };
    $('#hats').append(button);
  });
  function dispose() {
    figure?.dispose();
    figure = null;
    if (renderer) {
      renderer.domElement.remove();
      renderer.forceContextLoss();
      renderer.dispose();
      renderer = null;
    }
    drag = null;
  }
  signal.addEventListener('abort',dispose,{once:true});
  function close() {
    modal.close();
    dispose();
  }
  $('#cancelLook').onclick = () => { close(); cancel(initial); };
  modal.oncancel = e => { e.preventDefault(); $('#cancelLook').click(); };
  input.oninput = () => input.setCustomValidity('');
  $('form').onsubmit = e => {
    e.preventDefault();
    const typed = input.value.trim();
    const name = cleanName(typed || input.placeholder);
    if (!name || (typed && /[<>]/.test(typed))) {
      input.setCustomValidity('Choose a nickname with letters, numbers or emoji. Leave it blank for a guest name.');
      input.reportValidity();
      return;
    }
    const look = profile('',{...draft,name});
    try { sessionStorage.setItem(key,JSON.stringify(look)); } catch {}
    close();
    save(look, initial);
  };
  function show(current) {
    initial = !current;
    if (!current) {
      try { current = JSON.parse(sessionStorage.getItem(key)); } catch {}
    }
    draft = profile(randomId(),current || {});
    input.setCustomValidity('');
    input.value = current ? draft.name : '';
    input.placeholder = current ? profile(randomId()).name : draft.name;
    $('#apply').textContent = initial ? 'Enter museum →' : 'Save changes';
    renderer = new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(390,500,false);
    const canvas = renderer.domElement;
    $('.stage').append(canvas);
    angle = .18;
    canvas.onpointerdown = e => {
      drag = {id:e.pointerId, x:e.clientX, angle};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      angle = drag.angle + (e.clientX-drag.x)*.025;
      render();
    };
    canvas.onlostpointercapture = () => drag = null;
    modal.showModal();
    modal.scrollTop = 0;
    refresh();
  }
  return {show, get open(){return modal.open;}};
}
