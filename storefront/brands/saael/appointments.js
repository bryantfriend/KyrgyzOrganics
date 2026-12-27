import {escapeText as esc} from './map.js';
import {minutesFromTime,availableTimes} from './calendar-data.js';

export async function bookingCall(action,fields={}){
 const {functions,httpsCallable}=await import('../../../firebase-config.js');
 return (await httpsCallable(functions,'saaelBookings')({...fields,action})).data;
}
const digits=s=>String(s||'').replace(/[^0-9]/g,'');
const wa=(number,message,label)=>'<a target="_blank" rel="noopener noreferrer" href="https://wa.me/'+digits(number)+'?text='+encodeURIComponent(message)+'">'+label+' ↗</a>';
const readable=date=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'});
export function requestPanel(container,content,getSelection,preview,refresh){
 const box=document.createElement('div');
 box.className='sa-request';
 container.append(box);
 const phone=digits(content.bookingWhatsApp);
 const id=crypto.randomUUID();
 box.innerHTML=`<style>
#saael-root .sa-request{background:#f8f6ef;border:1px solid #ded6c1;border-radius:16px;padding:clamp(14px,3vw,26px);margin:18px 0;color:#253e39}
#saael-root .sa-request h3{margin:0 0 10px;font:26px Georgia}
#saael-root .sa-request label{display:block;margin:15px 0;font:600 15px/1.45 system-ui}
#saael-root .sa-request :is(input:not([type=checkbox]),textarea){display:block;width:100%;box-sizing:border-box;font:16px system-ui;background:white;color:#173a35;border:1px solid #c9c5b6;border-radius:10px;margin-top:5px;padding:12px}
#saael-root .sa-request label.agree{display:flex;gap:10px;font-weight:400}
#saael-root .sa-request input[type=checkbox]{width:21px;height:21px;flex:none;accent-color:#19584d}
#saael-root .sa-request button{width:100%;background:#19584d;color:white;min-height:48px}
#saael-root .sa-request [role=status]{color:#883824}
#saael-root .sa-request a{color:#19584d;text-decoration:underline}
</style><h3>Request a session</h3><p data-summary></p>
 <p>Saikal will agree on the time and price with you before confirming. No payment is taken here.</p>
 <form>
 <label>Your name<input required autocomplete="name" name="clientName" maxlength="80"></label>
 <label>WhatsApp with country code<input required name="phone" type="tel" autocomplete="tel" placeholder="+996 …" maxlength="30"></label>
 <label>When would suit you? (optional)<textarea name="preference" maxlength="250" placeholder="For example, Tuesday afternoon"></textarea></label>
 <label class="agree"><input required type="checkbox"> I agree to share these details with Saikal’s appointment team to arrange my session.</label>
 <button type="submit" class="sa-primary" ${preview?'disabled':''}>${preview?'Preview only':'Send request'}</button>
 <p role="status"></p></form>
 ${/^[1-9]\d{7,14}$/.test(phone)?'<p>Prefer to chat directly? '+wa(phone,'Hello Saikal, I would like to arrange a session.','Open WhatsApp')+'<br>Only the form above creates a website request.</p>':''}`;
 const form=box.querySelector('form'),status=box.querySelector('[role=status]');
 function update(){
  const {service,date,time}=getSelection();
  box.querySelector('[data-summary]').textContent=(service?.title||'By arrangement')+(time?' · '+readable(date)+' at '+time+' · '+content.timeZone:' · Choose a time together');
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  if(preview||form.querySelector('button').disabled)return;
  const {service,date,time}=getSelection(),button=form.querySelector('button');
  const name=form.elements.clientName.value.trim(),phone=form.elements.phone.value.trim();
  if(!name||!/^\+[1-9]\d{7,14}$/.test(phone.replace(/[ ()-]/g,''))){status.textContent='Enter a name and a number starting with + and your country code.';return;}
  button.disabled=true;status.textContent='Sending your request…';
  try{
   await bookingCall('request',{name,phone,preference:form.elements.preference.value,id,consent:true,serviceId:service?.id||'',date:time?date:'',time,});
   container.innerHTML='<div class="sa-request" role="status"><h3>Thank you, '+esc(name)+'!</h3><p>Your request is in Saikal’s inbox. Your appointment is pending until she confirms the time with you on WhatsApp.</p><p>Reference · '+id.slice(0,8)+'</p></div>';
   container.scrollIntoView({block:'nearest'});
  }catch(err){
   button.disabled=false;status.textContent=err.code?.startsWith('functions/')&&err.code!=='functions/internal'?err.message:'We could not verify your request. Please retry here.';
   if(err.code==='functions/already-exists')refresh();
  }
 };
 update();return update;
}

export function freeTimes(content,service,date,busy){
 return availableTimes(content,service,date).filter(t=>{
  const start=minutesFromTime(t);
  return !(busy.get(date)||[]).some(([a,b])=>start<b&&start+service.durationMinutes>a);
 });
}

export function mountInbox(panel,zone){
 const list=document.createElement('div');
 list.className='appointment-list';
 panel.append(list);
 let rows=[],filter='pending',version=0,loading=false,selected='';
 const current=new Date();
 let month=new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth(),1));
 const notice=document.createElement('p');notice.setAttribute('role','status');list.before(notice);
 const button=(action,label)=>'<button type="button" data-appt="'+action+'">'+label+'</button>';
 function render(){
  const visible=rows.filter(a=>filter==='past'?['completed','cancelled'].includes(a.status):a.status===filter&&(!selected||a.date===selected));
  if(filter==='confirmed')visible.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  list.innerHTML='<div class="week-line">'+[['pending','Requests'],['confirmed','Confirmed'],['past','History']].map(([id,title])=>'<button type="button" data-filter="'+id+'" aria-pressed="'+(id===filter)+'">'+title+(id==='pending'?' ('+rows.filter(r=>r.status===id).length+')':'')+'</button>').join('')+button('refresh','Refresh')+'</div>';
  if(filter==='confirmed'){
   const dates=rows.filter(a=>a.status==='confirmed').map(a=>a.date);
   const key=month.toISOString().slice(0,7);
   const days=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
   const grid=Array.from({length:days},(_,i)=>{
    const date=key+'-'+String(i+1).padStart(2,'0'),count=dates.filter(d=>d===date).length;
    return '<button type="button" data-visit="'+date+'" aria-pressed="'+(date===selected)+'" '+(count?'':'disabled')+'>'+(i+1)+(count?' •':'')+'</button>';
   }).join('');
   list.insertAdjacentHTML('beforeend','<div class="week-line">'+button('prev','‹')+'<b>'+month.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+'</b>'+button('next','›')+'</div><div class="visit-grid">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat((month.getUTCDay()+6)%7)+grid+'</div><p>'+(selected?button('all','Show all dates'):'Select a marked day to filter appointments.')+'</p>');
  }
  if(!visible.length)list.insertAdjacentHTML('beforeend','<p>'+({pending:'No new requests.',confirmed:'No confirmed appointments.',past:'No past appointments.'})[filter]+'</p>');
  for(const a of visible){
   const card=document.createElement('article');card.className='sa-admin-record';card.dataset.id=a.id;
   const when=a.date?readable(a.date)+' · '+a.time+' · '+a.zone+' · '+a.duration+' min':'By arrangement';
   const message='Hello '+a.name+', '+({pending:'let’s arrange a time for your session.',confirmed:'your session is confirmed for '+when+'.',cancelled:'your appointment has been cancelled.',completed:'thank you for your visit.'})[a.status];
   card.innerHTML=`<small>${esc(a.status.toUpperCase())} · ${esc(a.id.slice(0,8))} · Received ${esc(new Date(a.created).toLocaleDateString('en-GB'))}</small>
    <h4>${esc(a.name)}</h4><b>${esc(a.service)}</b><p>${esc(when)}</p><p>${esc(a.preference)}</p>
    <p>${esc(a.phone)} · ${wa(a.phone,message,'Message on WhatsApp')}</p>
    ${filter==='past'?button('delete','Delete contact & record'):`<div class="sa-admin-fields">
     <label class="sa-admin-field">Agreed date<input type="date" value="${esc(a.date||'')}"></label>
     <label class="sa-admin-field">Start · ${esc(zone())}<input type="time" value="${esc(a.time||'')}"></label>
     <label class="sa-admin-field">Minutes<input type="number" min="5" max="1440" value="${Number(a.duration)||60}"></label>
    </div><div class="week-line">${button('confirm',filter==='pending'?'Confirm appointment':'Reschedule')}${filter==='confirmed'?button('complete','Mark complete'):''}${button('cancel','Cancel appointment')}</div>`}`;
   card.querySelectorAll('input').forEach(input=>input.setAttribute('form','appointment-only'));
   list.append(card);
  }
 }
 async function load(message=''){
  const v=++version;notice.textContent='Checking appointments…';
  try{
   const result=await bookingCall('list');
   if(v!==version||!panel.isConnected)return;
   rows=result;render();notice.textContent=message||'Changes here take effect immediately. Use WhatsApp to notify the visitor.';
  }catch(error){list.innerHTML=button('refresh','Try again');notice.textContent=error.message}
 }
 list.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))e.preventDefault()};
 list.oninput=e=>e.stopPropagation();
 list.onclick=async event=>{
  const b=event.target.closest('button');if(!b||loading)return;
  if(b.dataset.filter){filter=b.dataset.filter;selected='';return render()}
  if(b.dataset.visit){selected=b.dataset.visit;return render()}
  const action=b.dataset.appt;
  if(['prev','next','all'].includes(action)){
   if(action!=='all')month.setUTCMonth(month.getUTCMonth()+(action==='next'?1:-1));
   selected='';return render();
  }
  if(action==='refresh')return load();
  const card=b.closest('article'),row=rows.find(a=>a.id===card.dataset.id);
  const [date,time,duration]=card.querySelectorAll('input');
  if(action==='confirm'&&(!date.value||!time.value||!duration.value||!duration.checkValidity())){
   notice.textContent='Choose an agreed date, time and length first.';notice.scrollIntoView({block:'center'});return;
  }
  if(!confirm(({confirm:'Save this agreed time for ',cancel:'Cancel the appointment for ',complete:'Mark the session complete for ',delete:'Permanently delete the record for '})[action]+row.name+'?'))return;
  loading=true;b.disabled=true;
  try{
   await bookingCall(action,{id:row.id,revision:row.revision,...action==='confirm'?{date:date.value,time:time.value,duration:Number(duration.value)}:{}});
   filter=action==='confirm'?'confirmed':'past';
   selected=action==='confirm'?date.value:'';
   if(selected)month=new Date(selected.slice(0,7)+'-01T00:00:00Z');
   await load(action==='delete'?'Record deleted.':'Updated. Use Message on WhatsApp to tell the visitor.');
  }catch(e){notice.textContent=e.message}
  finally{loading=false;b.disabled=false;notice.scrollIntoView({block:'nearest'})}
 };
 return load;
}
