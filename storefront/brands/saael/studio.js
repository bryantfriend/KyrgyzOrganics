import {mountInbox} from './appointments.js';
// Keep a single draft across the artist's workspaces.
import {renderMap,escapeText} from './map.js';
export function mountStudio(host, initial='dashboard',draft){
 const editor=host.querySelector('[data-saael-editor]');
 const form=host.closest('form');
 const sections=[...editor.querySelectorAll(':scope > details')];
 const textSections=sections.filter(section=>!section.matches('.sa-availability-editor'));
 const collection=editor.querySelector('[data-collection=artworks]');
 const art=collection.closest('details');
 const add=art.querySelector('[data-add]');
 const dashboard=document.createElement('div');
 dashboard.className='studio-dashboard';
 dashboard.innerHTML=`<main><div class="week-line"><h3>Your website</h3><button type="button" data-map-toggle>Map view</button></div>
 <p>Choose a page to edit</p><div class="studio-cards"></div><div class="studio-map" hidden></div></main><aside></aside>`;
 const inbox=document.createElement('details');
 inbox.innerHTML='<summary>Appointments</summary><label class="sa-admin-field">Saikal’s public WhatsApp number (optional)<input type="tel" name="sa-bookingWhatsApp" maxlength="30" placeholder="+996 …"></label><p>Save website to display a WhatsApp link. Leave blank to accept requests through the form only.</p>';
 const number=inbox.querySelector('input');
 number.value=draft.read().bookingWhatsApp||'';
 number.oninput=()=>{number.setCustomValidity(number.value.trim()&&!/^\+[1-9]\d{7,14}$/.test(number.value.replace(/[ ()-]/g,''))?'Use + and the full country code.':'')};
 editor.append(inbox);sections.push(inbox);
 const loadAppointments=mountInbox(inbox,()=>editor.querySelector('[name=sa-timeZone]').value);
 const pages={
  dashboard:['Website',dashboard], appointments:['Appointments',inbox],
  paintings:['Paintings',art], shop:['Products',art], museum:['Virtual museum',art],
  sessions:['Sessions',editor.querySelector('[data-collection=services]').closest('details')],
  calendar:['Availability',editor.querySelector('.sa-availability-editor')],
  home:['Homepage',textSections[0]], sections:['Site sections',editor.querySelector('[data-map-id]').parentElement],
  library:['Readings',editor.querySelector('[data-collection=articles]').closest('details')],
  labels:['Buttons & text',textSections[1]]
 };
 const nav=document.createElement('nav');
 nav.className='studio-nav';nav.setAttribute('aria-label','Artist studio');
 const heading=document.createElement('h3');
 const note=document.createElement('p');
 const actions=document.createElement('div');actions.className='studio-actions';
 const link=document.createElement('a');link.target='_blank';link.rel='noopener';
 actions.append(add,link);
 editor.before(nav,dashboard);
 draft.scheduling.attach(dashboard.querySelector('aside'));
 const frame=form.parentElement.querySelector('iframe');
 const visual=document.createElement('div');
 visual.className='studio-visual';
 visual.innerHTML='<button type="button" data-mode>Live editor</button><button type="button" data-size hidden>Phone view</button><button type="button" data-close-preview>Close preview</button>';
 host.prepend(visual);
 const tools=document.createElement('div');
 tools.className='section-tools';
 editor.prepend(tools);
 const cards=dashboard.querySelector('.studio-cards'),map=dashboard.querySelector('.studio-map');
 const btn=(key,text)=>'<button type="button" data-open="'+key+'">'+text+'</button>';
 const quick=document.createElement('div');quick.className='studio-quick';
 quick.innerHTML=btn('dashboard','Edit a page')+btn('new','Add a painting')+btn('calendar','Set my hours');
 for(const [i,b] of [...quick.children].entries()){
  const icon=document.createElement('i');
  icon.style.backgroundPosition=['0% 0%','0% 100%','66.67% 100%'][i];
  b.prepend(icon);
 }
 dashboard.prepend(quick);
 function redraw(){
  const data=draft.read();
  const dest=id=>data.destinations.find(d=>d.id===id);
  cards.innerHTML=['home','library','community','gallery','create','serve','healing','shop'].map((id,i)=>{
   const d=dest(id);
   return btn(id==='home'?'home':'section-'+id,'<i style="background-position:'+((i%4)*100/3)+'% '+(i>=4?100:0)+'%"></i><span>'+escapeText(d?.title||'Homepage')+'<small>✎ Edit'+(d?.enabled===false?' · Hidden':'')+'</small></span>');
  }).join('');
  map.innerHTML=btn('home','Edit homepage')+renderMap({...data,destinations:data.destinations.map(d=>({...d,enabled:true}))});
 }
 dashboard.querySelector('[data-map-toggle]').onclick=e=>{
  map.hidden=!map.hidden;cards.hidden=!map.hidden;e.target.textContent=map.hidden?'Map view':'Page cards';
 };
 const preview=()=>form.dispatchEvent(new Event('studio-preview'));
 function mode(on){
  form.classList.toggle('visual-mode',on);
  visual.querySelector('[data-mode]').textContent=on?'Finish editing':'Live editor';
  visual.querySelector('[data-size]').hidden=!on;
  frame.hidden=!on;
  if(on&&active==='dashboard')show('home');
  if(on&&innerWidth<=1000)frame.scrollIntoView({block:'start'});
  preview();
 }
 visual.querySelector('[data-mode]').onclick=()=>mode(!form.classList.contains('visual-mode'));
 visual.querySelector('[data-close-preview]').onclick=()=>mode(false);
 visual.querySelector('[data-size]').onclick=e=>{
  e.target.textContent=frame.classList.toggle('phone-view')?'Full width':'Phone view';
 };
 form.querySelector('[data-tool=preview]').onclick=()=>{
  mode(false);frame.hidden=false;preview();frame.scrollIntoView({block:'start'});
 };
 function go(key,field){
  const id=key.startsWith('section-')?key.slice(8):'';
  show(id?'sections':key==='new'?'paintings':key);
  if(key==='new')return add.click();
  if(key==='dashboard')return dashboard.querySelector('main').scrollIntoView({block:'center'});
  if(id){
   const entry=editor.querySelector('[data-map-id="'+id+'"]');
   if(!entry)return;
   editor.querySelectorAll('[data-map-id]').forEach(d=>{d.hidden=d!==entry;d.open=d===entry});
   heading.textContent=entry.querySelector('[name=title]').value;
   form.dataset.destination=id;
   tools.innerHTML=btn('dashboard','← All pages')+({
    gallery:btn('museum','Manage museum')+btn('paintings','All paintings'),
    shop:btn('shop','Edit products'),library:btn('library','Edit readings'),
    healing:btn('sessions','Edit sessions')+btn('calendar','Availability')
   }[id]||'');
  }
  if(!frame.hidden)preview();
  const input=field&&editor.querySelector('[name="'+field+'"]');
  if(input){input.focus();input.scrollIntoView({block:'center'})}
  else host.scrollIntoView({block:'start'});
 }
 host.onclick=e=>{
  const el=e.target.closest('[data-open],[data-destination]');
  if(el)go(el.dataset.open||'section-'+el.dataset.destination);
 };
 map.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.dataset.destination){e.preventDefault();go('section-'+e.target.dataset.destination)}};

 if(form.onStudioSelect)form.removeEventListener('studio-select',form.onStudioSelect);
 form.onStudioSelect=e=>go(e.detail.key,e.detail.field);
 form.addEventListener('studio-select',form.onStudioSelect);
 editor.prepend(heading,note,actions);
 const empty=document.createElement('p');empty.textContent='No paintings here yet. Add one or choose an existing work under Paintings.';
 collection.after(empty);
 let active;
 const rows=()=>[...collection.children];
 function refresh(){
  const filter=active==='shop'?'inShop':active==='museum'?'inMuseum':null;
  rows().forEach(row=>{
   row.hidden=!!filter&&!row.querySelector('[name='+filter+']').checked;
   row.querySelector('legend').textContent=row.querySelector('[name=title]').value||'New painting';
   for(const name of ['inShop','inMuseum']){
    const input=row.querySelector('[name='+name+']');
    input.closest('label').classList.add('display-choice');
   }
  });
  empty.hidden=rows().some(row=>!row.hidden);
  for(const key of ['paintings','shop','museum']){
   const count=key==='paintings'?rows().length:collection.querySelectorAll('[name='+(key==='shop'?'inShop':'inMuseum')+']:checked').length;
   nav.querySelector('[data-page='+key+'] small').textContent=count;
  }
 }
 function show(key){
  if(!pages[key])return;
  tools.replaceChildren();
  editor.querySelectorAll('[data-map-id]').forEach(d=>{d.hidden=false;d.open=false});
  delete form.dataset.destination;
  dashboard.hidden=key!=='dashboard';
  editor.hidden=key==='dashboard';
  if(!dashboard.hidden){redraw();if(form.classList.contains('visual-mode'))mode(false)}
  active=key;host.dataset.page=key;
  const [title,section]=pages[key];
  sections.forEach(item=>{item.hidden=item!==section;item.open=item===section;});
  for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn.dataset.page===key));
  if(key==='appointments')loadAppointments();
  heading.textContent=title;
  actions.hidden=section!==art;
  note.textContent=({
   paintings:'Choose the shop, the museum, or both. Upload a JPG, PNG, WebP or GIF under 5 MB, or paste a public image link.',
   shop:'These paintings appear in Shop. Untick Show in shop to remove a listing and keep its photo.',
   museum:'Move paintings up or down to change the walk. Untick Show in museum to take a painting off the wall.',
   sessions:'Describe your meetings and set a price and length for each session.',
   appointments:'Agree on a time with the visitor before confirming. Messages are sent manually.',
   calendar:'Choose hours for session requests. Manage pending and confirmed visits in Appointments.',
   sections:'Edit text, pictures and links for each destination. Use the Shop link for purchase enquiries.'
  })[key]||'Preview your changes before publishing.';
  add.dataset.target=key;
  add.textContent=key==='shop'?'+ Add product':key==='museum'?'+ Add to museum':'+ Add painting';
  link.hidden=key==='paintings';link.href='/saael-s#'+key;
  link.textContent=key==='shop'?'View live shop ↗':'Visit live museum ↗';
  refresh();
 }
 for(const [key,[label]] of Object.entries(pages)){
  const button=document.createElement('button');button.type='button';button.dataset.page=key;
  button.textContent=label;button.append(document.createElement('small'));
  button.onclick=()=>go(key);nav.append(button);
 }
 editor.addEventListener('input',refresh);
 const feedback=message=>editor.dispatchEvent(new CustomEvent('studio-feedback',{bubbles:true,detail:message}));
 editor.addEventListener('change',e=>{
  if(['inShop','inMuseum','enabled'].includes(e.target.name)){
   const place={inShop:'Shop',inMuseum:'Museum',enabled:'Page'}[e.target.name];
   feedback(place+(e.target.checked?' display enabled':' display turned off'));
  }
 });
 editor.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button?.matches('[data-up],[data-down]')){
   const row=button.closest('fieldset');
   row.scrollIntoView({block:'nearest'});
   feedback('Order updated');
  }
  if(button?.matches('[data-remove]')&&!button.isConnected)feedback('Entry removed');
 });
 add.addEventListener('click',()=>queueMicrotask(()=>{
  const row=collection.lastElementChild;
  row?.scrollIntoView({block:'center'});row?.querySelector('[name=title]').focus({preventScroll:true});
 }));
 editor.addEventListener('invalid',event=>{
  const section=sections.find(s=>s.contains(event.target));
  if(section?.hidden||event.target.closest('[hidden]'))show(Object.keys(pages).find(k=>pages[k][1]===section));
  const destination=event.target.closest('[data-map-id]');if(destination)destination.open=true;
 },true);
 form.querySelector('[type=submit]').title='Publish all website changes';
 show(initial);
}


