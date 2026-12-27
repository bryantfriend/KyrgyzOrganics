import {escapeText as esc} from './map.js';
import {occursOn,zonedNow,availableTimes,minutesFromTime,timeFromMinutes} from './calendar-data.js';

const shift=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
const weekday=date=>(new Date(date).getUTCDay()+6)%7;
const names=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const label=date=>new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const button=(action,title)=>'<button type="button" data-do="'+action+'">'+title+'</button>';

export function mountPlanner(editor,content,getServices){
 const panel=document.createElement('details');
 panel.className='sa-availability-editor';
 panel.innerHTML=`<summary>Availability</summary><div class="week-board"></div>
 <details><summary>Calendar heading, currency & time zone</summary>
 <div class="sa-admin-fields">${[['calendarTitle','Heading'],['currency','Currency (KGS, USD…)'],['timeZone','Time zone']].map(([k,t])=>'<label class="sa-admin-field">'+t+'<input name="sa-'+k+'" value="'+esc(content[k])+'"></label>').join('')}</div></details>`;
 editor.querySelectorAll('details')[1].before(panel);
 const board=panel.querySelector('.week-board');
 let windows=content.availability.map(w=>({...w}));
 const daysOff=new Set(content.daysOff||[]);
 const zone=()=>panel.querySelector('[name=sa-timeZone]').value.trim();
 const today=()=>{try{return zonedNow(zone()).date}catch{return zonedNow('Asia/Bishkek').date}};
 let date=today(),sidebar;
 const modal=document.createElement('dialog');
 modal.className='hours-dialog';
 editor.after(modal);
 modal.onclose=()=>modal.replaceChildren();
 modal.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 const serviceRows=()=>[...editor.querySelector('[data-collection=services]').children];
 const services=()=>getServices().map((s,i)=>({...s,durationMinutes:Number(serviceRows()[i].querySelector('[name=durationMinutes]').value)}));
 const notify=message=>{
  editor.dispatchEvent(new Event('input',{bubbles:true}));
  editor.dispatchEvent(new CustomEvent('studio-feedback',{bubbles:true,detail:message}));
 };
 function render(){
  const monday=shift(date,-weekday(date));
  const days=names.map((_,i)=>shift(monday,i));
  const matches=d=>windows.filter(w=>occursOn(w,d)).sort((a,b)=>a.start.localeCompare(b.start));
  const blocked=daysOff.has(date);
  const list=matches(date);
  const slots=services().map(s=>{
   let times=[];
   try{times=availableTimes({availability:windows,timeZone:zone(),daysOff:[...daysOff]},s,date)}catch{}
   return times.length?'<div><strong>'+esc(s.title)+'</strong><p>'+times.join(' · ')+'</p></div>':'';
  }).join('');
  const bar=`<div class="week-line">${button('prev','‹')}<b>${label(monday)} – ${label(days[6])}</b>${button('next','›')}</div>`;
  const strip='<div class="week-days">'+days.map((d,i)=>'<button type="button" data-day="'+d+'" aria-pressed="'+(d===date)+'">'+names[i]+'<b>'+Number(d.slice(-2))+'</b><i>'+(daysOff.has(d)?'×':matches(d).length?'●':'')+'</i></button>').join('')+'</div>';
  const controls='<div class="week-line">'+button('add','+ Add hours')+button('off',blocked?'Reopen day':'Mark day off')+'</div>';
  const summary='<h4>'+names[weekday(date)]+', '+label(date)+'</h4><p>'+esc(zone())+(blocked?' · Day off':'')+'</p>';
  const detail=blocked?'':list.map(w=>'<div class="hour-row"><span><b>'+w.start+' – '+w.end+'</b> '+(w.weekly?'↻ Weekly':'')+'<br>'+esc(w.serviceId?services().find(s=>s.id===w.serviceId)?.title||'Missing session':'All sessions')+'</span>'+button('edit-'+windows.indexOf(w),'Edit')+'</div>').join('');
  const empty=blocked?'No sessions shown on this date.':list.length?'No upcoming times. Check session length and date.':'No hours yet. Choose Add hours to start.';
  const visitor='<div class="slot-preview"><small>WHAT VISITORS SEE</small>'+(slots||'<p>'+empty+'</p>')+'</div>';
  const hours=days.flatMap(d=>matches(d).flatMap(w=>[minutesFromTime(w.start)/60,minutesFromTime(w.end)/60]));
  const first=Math.floor(Math.min(9,...hours)),last=Math.ceil(Math.max(17,...hours));
  const scale='<aside>'+Array.from({length:last-first},(_,i)=>'<span>'+timeFromMinutes((i+first)*60)+'</span>').join('')+'</aside>';
  const grid=scale+days.map(d=>{
   if(daysOff.has(d))return '<div class="off-column">Day off</div>';
   const blocks=matches(d);
   const lanes=blocks.some((w,i)=>i&&blocks[i-1].end>w.start)?blocks.length:1;
   return '<div>'+Array.from({length:last-first},(_,i)=>'<button type="button" aria-label="Add hours on '+label(d)+' at '+(i+first)+':00" data-do="at-'+d+'-'+(i+first)+'"></button>').join('')+
    blocks.map((w,i)=>{
     const top=(minutesFromTime(w.start)/60-first)*36;
     const height=(minutesFromTime(w.end)-minutesFromTime(w.start))*.6;
     return '<button type="button" class="range" data-do="edit-'+windows.indexOf(w)+'" style="top:'+top+'px;height:'+Math.max(20,height)+'px;left:'+(i%lanes)*100/lanes+'%;width:'+100/lanes+'%">'+w.start+(height>34?'<br>'+w.end:'')+'</button>';
    }).join('')+'</div>';
  }).join('');
  board.innerHTML=bar+strip+'<div class="week-overview">'+grid+'</div><div class="week-caption">Select an empty hour to add time. Select a green block to edit.</div>'+
   '<div class="week-line">'+button('today','Today')+'<input type="date" aria-label="Jump to date" value="'+date+'"></div>'+summary+controls+detail+visitor+
   '<details><summary>All schedules ('+windows.length+') & days off ('+daysOff.size+')</summary>'+windows.map((w,i)=>button('edit-'+i,(w.weekly?'Every '+names[weekday(w.date)]+' from ':'')+label(w.date)+' · '+w.start+' – '+w.end)).join('')+[...daysOff].sort().map(d=>button('go-'+d,label(d)+' · Day off')).join('')+'</details>';
  if(sidebar)sidebar.innerHTML='<h3>This week</h3>'+bar+strip+summary+visitor+controls+button('calendar','Open calendar ↗');
 }
 function open(index,hour=10){
  const original=windows[index];
  const w=original||{date,start:timeFromMinutes(hour*60),end:timeFromMinutes(Math.min(1439,(hour+3)*60)),weekly:false,serviceId:services()[0]?.id||''};
  modal.innerHTML=`<div class="week-line"><h3>${original?'Edit hours':'Set my hours'}</h3>${button('cancel','Close')}</div>
  <label>1 · Starting on<input type="date" data-startday value="${w.date}"></label>
  <label><input type="checkbox" data-repeat ${w.weekly?'checked':''}> Repeat every week</label>
  <div class="repeat-days">${names.map((name,i)=>'<label><input type="checkbox" value="'+i+'" '+(i===weekday(w.date)?'checked':'')+'>'+name+'</label>').join('')}</div>
  <div class="week-line"><label>From<input type="time" data-from value="${w.start}"></label><label>Until<input type="time" data-to value="${w.end}"></label></div>
  <label>2 · Session<select data-service><option value="">All sessions</option>${services().map(s=>'<option value="'+esc(s.id)+'">'+esc(s.title)+'</option>').join('')}</select></label>
  <div data-length><label>Session length in minutes<input type="number" min="5" max="1440" data-minutes></label>
  <div class="length-choices">${[30,45,60,90].map(n=>button('duration-'+n,n+' min')).join('')}</div></div>
  <div class="slot-preview" aria-live="polite"></div>
  <div class="week-line">${button('apply','Add to draft')}${original?button('delete',w.weekly?'Remove series':'Remove hours'):''}</div>`;
  const q=s=>modal.querySelector(s), service=q('[data-service]'), from=q('[data-from]'), to=q('[data-to]'), start=q('[data-startday]'), repeat=q('[data-repeat]'), duration=q('[data-minutes]');
  service.value=w.serviceId;
  function choose(){duration.value=services().find(s=>s.id===service.value)?.durationMinutes||60}
  choose();
  function review(){
   const len=Number(duration.value),a=minutesFromTime(from.value),b=minutesFromTime(to.value);
   const selected=[...modal.querySelectorAll('.repeat-days input:checked')].map(i=>+i.value);
   q('.repeat-days').hidden=!repeat.checked;
   q('[data-length]').hidden=!service.value;
   for(const choice of modal.querySelectorAll('.length-choices button'))choice.setAttribute('aria-pressed',String(choice.dataset.do==='duration-'+len));
   const dates=repeat.checked && start.value?selected.map(i=>shift(start.value,(i-weekday(start.value)+7)%7)).sort():[start.value];
   const valid=start.value && dates.length && b>a && service.selectedIndex>=0;
   const rows=services().filter(s=>!service.value||s.id===service.value);
   const preview=rows.map(s=>{
    const times=[],step=service.value?len:s.durationMinutes;
    if(valid && Number.isInteger(step)&&step>=5)for(let m=a;m+step<=b;m+=step)times.push(timeFromMinutes(m));
    return times.length?'<strong>'+esc(s.title)+'</strong><div class="time-pills">'+times.map(t=>'<span>'+t+'</span>').join('')+'</div>':'';
   });
   const ok=valid && preview.some(Boolean);
   q('[data-do=apply]').disabled=!ok;
   q('.slot-preview').innerHTML=!valid?'Choose a date, weekday and valid time range.':!rows.length?'Add a session first.':!ok?'Choose a session length that fits these hours.':'<b>3 · Review times</b><p>'+dates.map(d=>names[weekday(d)]+' '+label(d)+(daysOff.has(d)?' (day off)':'')).join(', ')+(repeat.checked?' · repeats weekly':'')+'</p>'+preview.filter(Boolean).join('<br>')+(service.value&&rows[0].durationMinutes!==len?'<p>This changes the session length on all dates.</p>':'');
   return ok?dates:[];
  }
  modal.oninput=e=>{
   e.stopPropagation();
   if(e.target===service)choose();
   if(e.target===start&&start.value){
    for(const day of modal.querySelectorAll('.repeat-days input'))day.checked=+day.value===weekday(start.value);
   }
   review();
  };
  modal.onclick=e=>{
   const action=e.target.closest('button')?.dataset.do;
   if(!action)return;
   if(action.startsWith('duration-')){duration.value=action.slice(9);review();return;}
   if(action==='cancel')return modal.close();
   if(action==='delete'){
    if(!confirm(original.weekly?'Remove this weekly series from every date?':'Remove these hours?'))return;
    windows.splice(index,1);
   }else{
    const dates=review();if(!dates.length)return;
    const rest=windows.filter(x=>x!==original);
    const added=dates.map(d=>({date:d,start:from.value,end:to.value,serviceId:service.value,weekly:repeat.checked}));
    if(rest.length+added.length>366)return alert('Remove older schedules first. The limit is 366.');
    if(service.value)serviceRows()[service.selectedIndex-1].querySelector('[name=durationMinutes]').value=duration.value;
    windows=rest.concat(added);date=dates[0];
   }
   modal.close();notify(action==='delete'?'Hours removed':original?'Hours updated':repeat.checked?'Weekly hours added':'Hours added');
  };
  review();modal.showModal();
 }
 function handle(event){
  const b=event.target.closest('button');if(!b)return;
  const k=b.dataset.do||'';
  if(k.startsWith('at-')){date=k.slice(3,13);render();return open(-1,+k.slice(14))}
  if(k==='calendar')return editor.parentNode.querySelector('button[data-page=calendar]').click();
  if(k==='add')return open(-1);
  if(k.startsWith('edit-'))return open(+k.slice(5));
  if(k==='off'){
   if(!daysOff.delete(date))daysOff.add(date);
   return notify(label(date)+(daysOff.has(date)?' marked off':' reopened'));
  }
  if(k==='today')date=today();
  if(k==='prev'||k==='next')date=shift(date,k==='prev'?-7:7);
  if(k.startsWith('go-'))date=k.slice(3);
  if(b.dataset.day)date=b.dataset.day;
  render();
 }
 board.onclick=handle;
 board.onchange=e=>{if(e.target.value){date=e.target.value;render()}};
 editor.addEventListener('input',e=>{if(!board.contains(e.target)&&!modal.contains(e.target))render()});
 render();
 return {read:()=>windows.map(w=>({...w})),daysOff:()=>[...daysOff].sort(),attach(el){sidebar=el;sidebar.onclick=handle;render()},
  selectedDate:()=>date,selectDate:d=>{date=d;render()}};
}


