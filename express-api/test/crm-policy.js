import assert from 'node:assert/strict';
import {validatedData,stages} from '../src/crm-policy.js';
const tx={pipelineItem:{findFirst:async({where})=>where.id===10&&where.kind==='SALES'?{id:10}:null}};
let count=0;
async function test(name,fn){await fn();console.log('PASS',name);count++}
await test('nine main sales and five work lanes plus legacy values',async()=>{assert.deepEqual(stages.SALES.slice(0,9),['FUTURE_REQ','DIGITAL_LEAD','CONTACTED','QUALIFIED','QUOTE_QUEUE','QUOTE_ENGAGED','READY_TO_CLOSE','READY_TO_DESPATCH','WON_LOST']);assert.deepEqual(stages.WORK.slice(0,5),['AWAITING_ACTION','IN_PROGRESS','BLOCKED','RETURNED','COMPLETED'])});
await test('reject unsupported stages',()=>assert.rejects(validatedData(tx,'SALES',{stage:'BLOCKED'}),/Invalid pipeline stage/));
await test('source change preserves pipeline stage and timestamp',async()=>{const data=await validatedData(tx,'SALES',{source:'META_ADS'},{stage:'DIGITAL_LEAD',outcome:''});assert.equal(data.stage,undefined);assert.equal(data.stageChangedAt,undefined);assert.equal(data.source,'META_ADS')});
await test('future classification preserves sales stage',async()=>{const data=await validatedData(tx,'SALES',{horizon:'LONG_TERM'},{stage:'FUTURE_REQ'});assert.equal(data.horizon,'LONG_TERM');assert.equal(data.stage,undefined)});
await test('close requires explicit outcome',()=>assert.rejects(validatedData(tx,'SALES',{stage:'WON_LOST'},{stage:'QUOTE_ENGAGED',outcome:''}),/Select Won or Lost/));
await test('close and reopen clear stale outcome',async()=>{const data=await validatedData(tx,'SALES',{stage:'WON_LOST',outcome:'WON'},{stage:'READY_TO_CLOSE'});assert.equal(data.outcome,'WON');assert.ok(data.stageChangedAt instanceof Date);const reopened=await validatedData(tx,'SALES',{stage:'QUOTE_ENGAGED'},{stage:'WON_LOST',outcome:'WON'});assert.equal(reopened.outcome,'')});
await test('incomplete checklist rejects complete',()=>assert.rejects(validatedData(tx,'WORK',{stage:'COMPLETED',checklist:[{label:'Pricing',done:false}]},{stage:'IN_PROGRESS'}),/Complete the checklist/));
await test('complete valid checklist',async()=>{const data=await validatedData(tx,'WORK',{stage:'COMPLETED',checklist:[{label:'Pricing',done:true}]},{stage:'IN_PROGRESS'});assert.equal(data.stage,'COMPLETED');assert.equal(JSON.parse(data.checklist)[0].done,true)});
await test('only work items may link to existing sales',async()=>{await assert.rejects(validatedData(tx,'WORK',{stage:'IN_PROGRESS',linkedOpportunityId:99}),/Invalid linked opportunity/);await assert.rejects(validatedData(tx,'SALES',{stage:'DIGITAL_LEAD',linkedOpportunityId:10}),/Invalid linked opportunity/);assert.equal((await validatedData(tx,'WORK',{stage:'IN_PROGRESS',linkedOpportunityId:10})).linkedOpportunityId,10)});
await test('legacy stage can still be saved',async()=>assert.equal((await validatedData(tx,'SALES',{stage:'QUOTE_SENT'})).stage,'QUOTE_SENT'));
console.log(`${count}/${count} CRM policy tests passed`);
