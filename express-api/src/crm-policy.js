export const stages={WORK:['AWAITING_ACTION','IN_PROGRESS','BLOCKED','RETURNED','COMPLETED','BOOKED','IN_REVIEW'],SALES:['FUTURE_REQ','DIGITAL_LEAD','CONTACTED','QUALIFIED','QUOTE_QUEUE','QUOTE_ENGAGED','READY_TO_CLOSE','READY_TO_DESPATCH','WON_LOST','LEAD','QUOTE_NOT_ENGAGED','QUOTE_SENT','QUOTE_NOT_ACCEPTED','QUOTE_ACCEPTED']};
const valid=(kind,stage)=>{if(!stages[kind].includes(stage))throw Object.assign(new Error('Invalid pipeline stage'),{status:400});};
const fail=message=>Object.assign(new Error(message),{status:400});
export async function validatedData(tx,kind,data,previous){
 const out={...data};valid(kind,out.stage??previous?.stage);
 if(out.linkedOpportunityId!=null){if(kind!=='WORK'||!await tx.pipelineItem.findFirst({where:{id:out.linkedOpportunityId,kind:'SALES'}}))throw fail('Invalid linked opportunity');}
 if(out.checklist!==undefined)out.checklist=JSON.stringify(out.checklist);
 if(out.checkpoints!==undefined)out.checkpoints=JSON.stringify(out.checkpoints);
 const stage=out.stage??previous?.stage;
 if(kind==='SALES'){
  if(stage==='WON_LOST'&&!['WON','LOST'].includes(out.outcome??previous?.outcome))throw fail('Select Won or Lost to close a deal');
  if(stage!=='WON_LOST')out.outcome='';
 }
 if(kind==='WORK'&&stage==='COMPLETED'){
  const checks=JSON.parse(out.checklist??previous?.checklist??'[]');if(checks.some(c=>!c.done))throw fail('Complete the checklist before completing the work item');
 }
 if(!previous||stage!==previous.stage)out.stageChangedAt=new Date();
 return out;
}
