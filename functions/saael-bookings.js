const {HttpsError,onCall}=require('firebase-functions/v2/https');
const {createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s).digest('hex');
function check(value,message,code='invalid-argument'){
 if(!value)throw new HttpsError(code,message);
}
const text=(value,max)=>typeof value==='string'&&value.trim().length<=max?value.trim():'';
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const validDate=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
function clock(time){
 check(typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time),'Choose a valid start time.');
 return Number(time.slice(0,2))*60+Number(time.slice(3));
}
function manager(auth){
 const token=auth?.token;
 return auth?.uid&&token&&(['superadmin','super_admin'].includes(token.role)||
  (token.companyId==='saael-s'&&['owner','admin','manager'].includes(token.role)));
}
function handler(db){
 const requests=db.collection('saaelAppointments');
 const locks=db.collection('saaelOccupied');
 return async request=>{
  const data=request.data||{},now=Date.now();
  if(data.action==='busy'){
   check(validDate(data.month+'-01'),'Choose a month.');
   const snap=await locks.orderBy('__name__').startAt(data.month+'-01').endAt(data.month+'-31').get();
   return snap.docs.map(d=>({date:d.id,ranges:Object.values(d.data().slots).map(({start,end})=>[start,end])}));
  }
  if(data.action==='request'){
   const name=text(data.name,80),phone=text(data.phone,30).replace(/[ ()-]/g,''),preference=text(data.preference,250);
   check(name&&/^\+[1-9]\d{7,14}$/.test(phone)&&validId(data.id)&&data.consent===true,'Add your name and WhatsApp number with country code and agree to be contacted.');
   const ref=requests.doc(data.id);
   const rate=db.collection('saaelBookingLimits').doc(hash('number:'+phone));
   const network=db.collection('saaelBookingLimits').doc(hash('ip:'+request.rawRequest.ip));
   return db.runTransaction(async tx=>{
    const [existing,config,limit,traffic]=await tx.getAll(ref,db.doc('storefront_configs/saael-s'),rate,network);
    if(existing.exists){
     check(existing.get('phone')===phone&&existing.get('name')===name,'Request already used.','already-exists');
     return {received:true};
    }
    const content=config.data()?.content?.saael||{};
    const service=data.serviceId?content.services?.find(s=>s.id===data.serviceId&&s.sample===false):null;
    check(!data.serviceId||service,'That session has changed. Refresh the page.');
    const item={name,phone,preference,service:service?.title||'Session by arrangement',status:'pending',created:now,revision:1};
    if(data.date||data.time){
     const {availableTimes}=await import('./saael-calendar.mjs');
     check(service&&validDate(data.date)&&availableTimes(content,service,data.date).includes(data.time),'Choose an available time.');
     const day=await tx.get(locks.doc(data.date)),start=clock(data.time);
     check(!Object.values(day.data()?.slots||{}).some(s=>start<s.end&&start+service.durationMinutes>s.start),'This time was just booked. Please choose another.','already-exists');
     Object.assign(item,{date:data.date,time:data.time,duration:service.durationMinutes,zone:content.timeZone});
    }
    for(const [snap,max] of [[limit,3],[traffic,20]]){
     const recent=(snap.data()?.recent||[]).filter(t=>now-t<3600000);
     check(recent.length<max,'Too many requests. Please try again later.','resource-exhausted');
     tx.set(snap.ref,{recent:[...recent,now]});
    }
    tx.create(ref,item);
    return {received:true};
   });
  }
  check(manager(request.auth),'Appointment details require an owner or manager account.','permission-denied');
  if(data.action==='list'){
   const result=await requests.orderBy('created','desc').get();
   return result.docs.map(d=>({...d.data(),id:d.id}));
  }
  check(validId(data.id)&&['confirm','cancel','complete','delete'].includes(data.action),'Choose an appointment.');
  const ref=requests.doc(data.id);
  return db.runTransaction(async tx=>{
   const snapshot=await tx.get(ref),old=snapshot.data();
   check(old&&old.revision===data.revision,'This appointment changed. Refresh and try again.','failed-precondition');
   const confirmed=old.status==='confirmed';
   if(data.action==='delete'){
    check(['cancelled','completed'].includes(old.status),'Cancel or complete this appointment first.');
    tx.delete(ref);return {ok:true};
   }
   check(confirmed||old.status==='pending','Appointment is closed.');
   const change={revision:old.revision+1,updated:now};
   if(data.action==='complete'){
    check(confirmed,'Confirm a time first.');
    change.status='completed';
   }else{
    const days=new Map();
    async function day(date){
     if(!days.has(date))days.set(date,(await tx.get(locks.doc(date))).data()?.slots||{});
     return days.get(date);
    }
    if(confirmed)delete (await day(old.date))[data.id];
    if(data.action==='confirm'){
     const {date,time,duration}=data,start=clock(time),end=start+duration;
     check(validDate(date)&&Number.isInteger(duration)&&duration>=5&&end<=1440,'Choose a valid date and duration within one day.');
     const config=(await tx.get(db.doc('storefront_configs/saael-s'))).data()?.content?.saael||{};
     const zone=config.timeZone||'Asia/Bishkek';
     const {zonedNow}=await import('./saael-calendar.mjs');
     const local=zonedNow(zone);
     check(date>local.date||(date===local.date&&time>local.time),'Choose a future time.');
     check(!config.daysOff?.includes(date),'This date is marked off. Reopen it or choose another date.');
     const slots=await day(date);
     check(!Object.values(slots).some(s=>start<s.end&&end>s.start),'Another appointment overlaps that time. Choose another time.','already-exists');
     slots[data.id]={start,end};
     Object.assign(change,{date,time,duration,zone,status:'confirmed'});
    }else change.status='cancelled';
    for(const [date,slots] of days)tx.set(locks.doc(date),{slots});
   }
   tx.update(ref,change);return {ok:true};
  });
 };
}
module.exports={handler,create:db=>onCall({region:'us-central1',maxInstances:4,timeoutSeconds:30},handler(db))};

