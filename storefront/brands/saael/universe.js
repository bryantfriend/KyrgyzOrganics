import { renderMap, escapeText } from './map.js';
import { safeImageUrl } from './content.js';
import { mountBookingCalendar } from './booking-calendar.js';
import { formatServicePrice } from './calendar-data.js';

export function mountUniverse(host, content) {
 const museum=content.artworks.filter(work=>work.inMuseum!==false);
 const shop=content.artworks.filter(work=>work.inShop===true);
 if(!location.pathname.endsWith('/editor-preview.html')){
  content={...content,services:content.services.filter(item=>item.sample===false)};
 }
 var previous = document.getElementById('saael-root');
 var signature = JSON.stringify(content);
 if (previous && previous.dataset.content === signature) return;
 if (previous) { previous.remove(); document.body.classList.remove('sa-dialog-open'); }
 var root = document.createElement('div');
 root.id = 'saael-root'; root.dataset.content = signature;
 root.className = content.motion === false ? 'sa-still' : '';
 var destinations = content.destinations.filter(function visible(item) { return item.enabled !== false; });
 root.innerHTML = '<a class="sa-skip" href="#sa-explore">Skip to explore</a><header class="sa-header"><a class="sa-brand" href="#sa-explore"><img src="'+escapeText(content.logoUrl)+'" alt="Original crowned-profile logo" width="56" height="56"><span>UNIVERSE <small>OF SaaEl</small></span></a><nav aria-label="Main navigation"><a href="#sa-explore">'+escapeText(content.exploreLabel)+'</a><button data-action="services">'+escapeText(content.servicesLabel)+'</button>'+(destinations.some(function community(item){return item.id==='community';})?'<button data-destination="community">'+escapeText(content.communityLabel)+'</button>':'')+'</nav><button class="sa-primary" data-action="booking">'+escapeText(content.bookingLabel)+' <span aria-hidden="true">↗</span></button></header><main><section class="sa-intro"><div><p class="sa-eyebrow">'+escapeText(content.strapline)+'</p><h1>'+escapeText(content.headline)+'</h1><p class="sa-intro-note">'+escapeText(content.welcome)+'</p></div><aside class="sa-booking-card"><span class="sa-small-star" aria-hidden="true">✧</span><h2>'+escapeText(content.bookingTitle)+'</h2><p>'+escapeText(content.bookingText)+'</p><button data-action="booking">'+escapeText(content.bookingLabel)+' <span aria-hidden="true">↗</span></button></aside></section><section id="sa-explore" tabindex="-1" aria-label="Explore the universe"><div class="sa-map-frame">'+renderMap(content)+'<div class="sa-crowned"><img src="'+escapeText(content.logoUrl)+'" alt="Original SaaEl crowned profile"></div></div><div class="sa-destination-list" hidden>'+destinations.map(function card(item){return '<button class="sa-list-card" data-destination="'+item.id+'" style="--destination-color:'+item.color+'"><span class="sa-list-symbol" aria-hidden="true">✧</span><span><strong>'+escapeText(item.title)+'</strong><small>'+escapeText(item.subtitle)+'</small></span><span aria-hidden="true">↗</span></button>';}).join('')+'</div><div class="sa-controls"><div class="sa-view-toggle" role="group" aria-label="Explore view"><button data-view="map" aria-pressed="true">◈ &nbsp; Map</button><button data-view="list" aria-pressed="false">☷ &nbsp; List</button></div><p>'+escapeText(content.invitation)+'</p><button data-action="services">'+escapeText(content.exploreServicesLabel)+' <span aria-hidden="true">↗</span></button></div></section></main><footer class="sa-footer"><span>UNIVERSE OF SaaEl</span><p>'+escapeText(content.footerText)+'</p><a href="/admin/admin.html?companyId=saael-s">Admin login ↗</a></footer><dialog class="sa-dialog" aria-labelledby="sa-panel-title"><div class="sa-dialog-top"><span>UNIVERSE OF SaaEl</span><button class="sa-close" aria-label="Close panel">×</button></div><div class="sa-panel-body"></div><nav class="sa-panel-paths" aria-label="Explore another destination">'+destinations.map(function path(item){return '<button data-destination="'+item.id+'">'+escapeText(item.title)+'</button>';}).join('')+'</nav></dialog>';
 root.style.setProperty('--ink',content.textColor);
 root.style.setProperty('--gold',content.accentColor);
 root.style.setProperty('--page-background',content.backgroundColor);
 root.style.setProperty('--heading-font',content.headingFont);
 root.style.setProperty('--body-font',content.bodyFont);
 host.appendChild(root);
 document.title = 'UNIVERSE OF SaaEl';
 var dialog = root.querySelector('dialog');
 var panel = root.querySelector('.sa-panel-body');
 var trigger = null;
 function setView(view) {
  root.querySelector('.sa-map-frame').hidden = view !== 'map';
  root.querySelector('.sa-destination-list').hidden = view !== 'list';
  root.querySelectorAll('[data-view]').forEach(function pressed(button){button.setAttribute('aria-pressed', String(button.dataset.view===view));});
 }
 function showPanel(markup) {
  panel.innerHTML = markup;
  if (!dialog.open) { trigger = document.activeElement; dialog.showModal(); document.body.classList.add('sa-dialog-open'); }
  panel.querySelector('h2').setAttribute('tabindex','-1');
  panel.querySelector('h2').focus();
  dialog.scrollTop = 0;
  panel.querySelectorAll('img').forEach(function fallback(image){image.addEventListener('error',function missing(){image.hidden=true;var message=document.createElement('p');message.textContent='Artwork is unavailable. '+image.alt;image.after(message);});});
 }
 function heading(title, body) { return '<p class="sa-eyebrow">A PATH THROUGH THE UNIVERSE</p><h2 id="sa-panel-title">'+escapeText(title)+'</h2><p class="sa-panel-intro">'+escapeText(body)+'</p>'; }
 function pricing(item) { return '<p class="sa-service-price">'+escapeText(formatServicePrice(item,content.currency))+(item.durationMinutes?' · '+item.durationMinutes+' minutes':'')+'</p>'; }
 function openBooking(serviceId) {
  showPanel('<p class="sa-eyebrow">SESSIONS WITH SAIKAL</p><h2 id="sa-panel-title">'+escapeText(content.calendarTitle)+'</h2><p class="sa-panel-intro">'+escapeText(content.services.some(s=>s.sample===false)?content.bookingNotice:'Tell Saikal when you would like to meet.')+'</p><div class="sa-booking-calendar-host"></div>');
  mountBookingCalendar(panel.querySelector('.sa-booking-calendar-host'),content,serviceId);
 }
 function serviceCards(items) {
  return items.length ? items.map(function service(item){var index=content.services.indexOf(item);return '<button class="sa-content-card" data-service="'+index+'">'+(item.sample!==false?'<small>Sample offering</small>':'')+'<h3>'+escapeText(item.title)+'</h3><p>'+escapeText(item.description)+'</p>'+pricing(item)+'<span>View details ↗</span></button>';}).join('') : '<p class="sa-empty">Sessions are arranged individually. Use the booking button to request a time.</p>';
 }
 function openServices() {
  showPanel(heading(content.servicesTitle,content.servicesIntroduction)+'<label class="sa-search">'+escapeText(content.searchLabel)+'<input type="search" placeholder="'+escapeText(content.searchPlaceholder)+'" aria-controls="sa-service-results"></label><div id="sa-service-results" class="sa-content-grid">'+serviceCards(content.services)+'</div><button class="sa-primary" data-action="booking">'+escapeText(content.availabilityLabel)+' ↗</button>');
  panel.querySelector('input').addEventListener('input',function search(event){var query=event.target.value.toLowerCase().trim();panel.querySelector('#sa-service-results').innerHTML=serviceCards(content.services.filter(function match(item){return (item.title+' '+item.description).toLowerCase().includes(query);}));});
 }
 function openDestination(id) {
  var item=destinations.find(function match(destination){return destination.id===id;});
  if (!item) return;
  const intro=id==='shop' && shop.length && item.introduction.startsWith('The collection is being prepared.')?'Explore paintings available from Saikal.':item.introduction;
  var markup=heading(item.title,intro);
  if(id==='gallery' && museum.length) markup+='<button class="sa-primary" data-tour>Enter the 3D museum ↗</button><p role="status" data-tour-note>Walk with the joystick. Drag to look around or enable phone motion.</p>';
  if(item.imageUrl && safeImageUrl(item.imageUrl)) markup+='<img class="sa-lightbox-image" src="'+escapeText(safeImageUrl(item.imageUrl))+'" alt="'+escapeText(item.title)+'">';
  if(item.body) markup+=item.body.split('\n\n').map(function paragraph(text){return '<p>'+escapeText(text).replace(/\n/g,'<br>')+'</p>';}).join('');
  if(item.linkUrl && /^https?:\/\//i.test(item.linkUrl)) markup+='<a class="sa-primary" href="'+escapeText(item.linkUrl)+'" target="_blank" rel="noopener noreferrer">'+escapeText(item.linkLabel || 'Learn more')+' ↗</a>';
  if (id==='healing') markup+='<div class="sa-content-grid">'+serviceCards(content.services)+'</div><button class="sa-primary" data-action="booking">'+escapeText(content.availabilityLabel)+' ↗</button>';
  if (id==='library') markup+='<div class="sa-content-grid">'+(content.articles.length?content.articles.map(function article(item,index){return '<button class="sa-content-card" data-article="'+index+'"><h3>'+escapeText(item.title)+'</h3><p>'+escapeText(item.summary)+'</p><span>Read ↗</span></button>';}).join(''):'<p class="sa-empty">No readings have been published yet.</p>')+'</div>';
  if(id==='gallery'||id==='shop'){
   const items=id==='shop'?shop:museum;
   markup+='<div class="sa-content-grid">'+items.map((work,index)=>{
    const price=id==='shop' && work.salePrice!=null?escapeText(String(work.salePrice)+' '+content.currency):'View artwork ↗';
    return '<button class="sa-content-card" data-source="'+id+'" data-artwork="'+index+'"><img loading="lazy" src="'+escapeText(safeImageUrl(work.imageUrl))+'" alt="'+escapeText(work.title)+'"><h3>'+escapeText(work.title)+'</h3><span>'+price+'</span></button>';
   }).join('')+'</div>';
   if(!items.length && id==='gallery')markup+='<p class="sa-empty">No artworks have been published yet.</p>';
  }
  showPanel(markup);
 }
 root.addEventListener('click',function handleClick(event){
  var button=event.target.closest('button, [data-destination]');
  if (!button) return;
  if(button.hasAttribute('data-tour')){
   button.disabled=true;
   import('./museum.js').then(({visit})=>{
    if(dialog.open && button.isConnected) visit(panel,museum);
   }).catch(()=>{
    if(button.isConnected) panel.querySelector('[data-tour-note]').textContent='3D is unavailable here. Browse the paintings below.';
   }).finally(()=>button.disabled=false);
  }
  if (button.dataset.view) setView(button.dataset.view);
  if (button.classList.contains('sa-close')) dialog.close();
  if (button.dataset.destination) openDestination(button.dataset.destination);
  if (button.dataset.action==='services') openServices();
  if (button.dataset.action==='booking') openBooking(button.dataset.bookService);
  if (button.dataset.service!==undefined) {var service=content.services[Number(button.dataset.service)];showPanel(heading(service.title,service.description)+(service.sample!==false?'<p class="sa-preview-notice">Sample offering — details awaiting confirmation.</p>':'')+pricing(service)+'<p class="sa-reading">'+escapeText(service.details)+'</p><button class="sa-primary" data-action="booking" data-book-service="'+escapeText(service.id)+'">'+escapeText(content.availabilityLabel)+' ↗</button>');}
  if (button.dataset.article!==undefined) {var article=content.articles[Number(button.dataset.article)];showPanel(heading(article.title,article.summary)+'<article class="sa-reading">'+escapeText(article.body)+'</article><button data-destination="library">← Back to Library</button>');}
  if(button.dataset.artwork!==undefined){
   const source=button.dataset.source;
   const artwork=(source==='shop'?shop:museum)[Number(button.dataset.artwork)];
   const price=source==='shop' && artwork.salePrice!=null?'<p>'+escapeText(String(artwork.salePrice)+' '+content.currency)+'</p>':'';
   showPanel(heading(artwork.title,artwork.caption)+price+'<img class="sa-lightbox-image" src="'+escapeText(safeImageUrl(artwork.imageUrl))+'" alt="'+escapeText(artwork.title)+'"><button data-destination="'+source+'">← Back to '+(source==='shop'?'Shop':'Art Gallery')+'</button>');
  }
 });
 root.addEventListener('keydown',function activateRegion(event){if(event.target.matches('.sa-region')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
 dialog.addEventListener('close',function restoreFocus(){
  // A delayed close event must not steal focus from a newly opened panel or
  // from a control the visitor has already moved to after closing.
  if (dialog.open) return;
  document.body.classList.remove('sa-dialog-open');
  if(trigger&&trigger.isConnected&&(document.activeElement===document.body||dialog.contains(document.activeElement)))trigger.focus();
 });
 dialog.addEventListener('click',function backdrop(event){if(event.target===dialog){var rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
 setView(content.defaultView);
 if (museum.length && destinations.some(item=>item.id==='gallery')) {
  const entrance=document.createElement('button');
  entrance.type='button';
  entrance.textContent='Enter the 3D Museum';
  entrance.style.cssText='display:flex;align-items:center;justify-content:center;gap:12px;width:100%;max-width:420px;min-height:64px;padding:14px 12px;margin:20px 0;background:linear-gradient(115deg,#112e3c,#244d59);color:#fff3d7;border:2px solid #d3ad65;border-radius:16px;box-shadow:0 5px 14px #142e3926;font:600 clamp(18px,5vw,23px) Georgia,serif;cursor:pointer';
  const arrow=document.createElement('span');
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent='↗';
  entrance.append(arrow);
  root.querySelector('.sa-intro-note').after(entrance);
  entrance.onclick=()=>{
   openDestination('gallery');
   panel.querySelector('[data-tour]')?.click();
  };
 }
 if(location.hash==='#book')openBooking();
 if(location.hash==='#shop')openDestination('shop');
 if(location.hash==='#museum'){
  openDestination('gallery');
  panel.querySelector('[data-tour]')?.click();
 }
 root.querySelectorAll('.sa-brand img,.sa-crowned img').forEach(function logoFallback(image){image.addEventListener('error',function fallback(){image.hidden=true;});});
}
