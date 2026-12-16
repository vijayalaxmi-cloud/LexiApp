import 'dotenv/config';
import cron from 'node-cron';
import {db} from './db.js';
import {event} from './domain.js';
export async function markOverdue(){return db.$transaction(async tx=>{const result=await tx.task.updateMany({where:{status:'OPEN',dueAt:{lt:new Date()}},data:{status:'OVERDUE'}});if(result.count)await event(tx,'tasks',{action:'overdue',count:result.count});return result.count;});}
const job=cron.schedule(process.env.JOB_CRON||'* * * * *',async()=>{try{console.log('Tasks marked overdue:',await markOverdue());}catch(e){console.error('Worker failed',e.name);}},{noOverlap:true});
for(const s of ['SIGINT','SIGTERM'])process.on(s,async()=>{job.stop();await db.$disconnect();process.exit(0);});
console.log('LexiApp worker started');
