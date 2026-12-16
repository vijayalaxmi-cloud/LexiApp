// Fictional demo records for the screenshot-based CRM. No existing rows are modified.
export async function seedCrmDemo(db){
 const now=new Date();const date=(n)=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
 const check=(done=false)=>JSON.stringify(['Customer Contact Details Complete','Equipment list finalized','Pricing confirmed'].map((label,i)=>({label,done:done||i<2})));
 const checkpoints=JSON.stringify(['Has Payment','Contract Sent','Contract Signed','PO Issued'].map(label=>({label,done:false})));
 const rows=[
 ['Wayne Ent.','FUTURE_REQ',2500000,'Bruce Wayne','INBOUND_PHONE','SHORT_TERM','NORMAL'],
 ['Enterprise software implementation','DIGITAL_LEAD',10000,'John Doe','META_ADS','UNSPECIFIED','HIGH'],
 ['Star Labs','DIGITAL_LEAD',456200,'Barry Allen','GOOGLE_ADS','UNSPECIFIED','LOW'],
 ['Daily Planet Inc','DIGITAL_LEAD',48200,'Clark Kent','ORGANIC_SEARCH','UNSPECIFIED','NORMAL'],
 ['Amazon Systems','CONTACTED',12500,'Diana Prince','INBOUND_PHONE','UNSPECIFIED','NORMAL'],
 ['D Star Inc','QUALIFIED',1001250,'Anakin Skywalker','META_ADS','UNSPECIFIED','HIGH'],
 ['Tatooniee Ent.','QUALIFIED',125000,'Luke Skywalker','GOOGLE_ADS','UNSPECIFIED','NORMAL'],
 ['Oscorp Industries','QUOTE_QUEUE',450000,'Peter Parker','ORGANIC_SEARCH','UNSPECIFIED','HIGH'],
 ['Harbour Equipment','QUOTE_ENGAGED',125000,'Sales Team','INBOUND_PHONE','UNSPECIFIED','NORMAL'],
 ['Stark Industries','READY_TO_CLOSE',215000,'Howard Potts','UNASSIGNED','UNSPECIFIED','HIGH'],
 ['Falcon-1','READY_TO_DESPATCH',85000,'Han Solo','UNASSIGNED','UNSPECIFIED','NORMAL'],
 ['Northstar Commercial','WON_LOST',85000,'Sales Team','UNASSIGNED','UNSPECIFIED','NORMAL'],
 ['Future equipment upgrade','FUTURE_REQ',18000,'Sales Team','UNASSIGNED','LONG_TERM','NORMAL'],
 ['Inbound commercial enquiry','DIGITAL_LEAD',35000,'Sales Team','INBOUND_PHONE','UNSPECIFIED','NORMAL']];
 const works=[['Quote Request','Vending Machine Wayne Ent.','AWAITING_ACTION','Sam','','Sales Support'],['Client Assessment','Enterprise software implementation','AWAITING_ACTION','Harry','','Finance'],['Ready for Fulfilment','3 Group Coffee Machine','IN_PROGRESS','Sam','Steven Colbert','Sales Support'],['Quote Request','Coffee Machine 6 Points Cafe','BLOCKED','Harry','Keanu Reeves','Sales Support'],['Client Assessment','Double Door Fridge Pho 99','RETURNED','Harry','Keanu Reeves','Finance'],['Ready for Fulfilment','Multiple Items by September','COMPLETED','Harry','Keanu Reeves','Operations']];
 await db.$transaction(async tx=>{let linked=null;for(const [title,stage,amount,assignee,source,horizon,priority] of rows){let item=await tx.pipelineItem.findFirst({where:{kind:'SALES',title,tag:'CRM Demo'}});if(!item)item=await tx.pipelineItem.create({data:{kind:'SALES',title,stage,amountCents:amount*100,assignee,source,horizon,priority,customer:title,tag:'CRM Demo',team:'Sales',expectedClose:date(14),expectedDelivery:date(21),probability:stage==='WON_LOST'?100:50,outcome:stage==='WON_LOST'?'WON':'',checkpoints,stageChangedAt:now}});if(title==='Enterprise software implementation')linked=item.id;}for(const [title,customer,stage,submittedBy,assignee,team] of works){if(!await tx.pipelineItem.findFirst({where:{kind:'WORK',title,customer,tag:'CRM Demo'}}))await tx.pipelineItem.create({data:{kind:'WORK',title,customer,stage,submittedBy,assignee,team,tag:'CRM Demo',checklist:check(stage==='COMPLETED'||stage==='RETURNED'),stageChangedAt:now,linkedOpportunityId:customer==='Enterprise software implementation'?linked:null}});}});
}
