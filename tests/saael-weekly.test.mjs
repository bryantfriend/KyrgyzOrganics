import assert from 'node:assert/strict';
import {availableTimes,validateScheduling} from '../storefront/brands/saael/calendar-data.js';
const service={id:'a',durationMinutes:60};
const schedule={timeZone:'Asia/Bishkek',currency:'KGS',services:[service],daysOff:['2030-01-08'],availability:[
 {date:'2030-01-01',start:'10:00',end:'15:00',serviceId:'a',weekly:true},
 {date:'2030-01-03',start:'10:00',end:'15:00',serviceId:'a',weekly:true},
 {date:'2030-01-02',start:'09:00',end:'10:00',serviceId:''}
]};
const slots=date=>availableTimes(schedule,service,date,new Date('2029-01-01T00:00Z'));
assert.deepEqual(validateScheduling(schedule),[]);
for(const d of ['2030-01-01','2030-01-03','2030-01-10','2030-01-15'])assert.deepEqual(slots(d),['10:00','11:00','12:00','13:00','14:00']);
for(const d of ['2029-12-25','2030-01-08','2030-01-09'])assert.deepEqual(slots(d),[]);
assert.deepEqual(slots('2030-01-02'),['09:00']);
assert.deepEqual(availableTimes(schedule,{...service,id:'b'},'2030-01-01',new Date('2029-01-01')),[]);
