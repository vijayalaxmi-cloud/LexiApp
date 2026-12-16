import assert from 'node:assert/strict';
import {answer,detectIntent,lookupTerm} from '../src/support/answer.js';
const product={sku:'EC40T10',name:'Turbofan EC40T10',stock:1,brand:'Moffat',category:'Cooking Appliances',details:'10 trays',updatedAt:new Date('2026-07-23T23:56:05Z')};
const order={reference:'ORD-1001',status:'CONFIRMED',amountCents:12900,updatedAt:new Date('2026-12-01T00:00:00Z')};
const db={product:{findUnique:async({where})=>where.sku===product.sku?product:null,findMany:async({where})=>where.OR.some(q=>product.name.includes(q.name?.contains||'__')||product.sku.includes(q.sku?.contains||'__'))?[product]:[]},order:{findUnique:async({where})=>where.reference===order.reference?order:null}};
let aiCalls=0;const askModel=async()=>{aiCalls++;return 'General guidance';};
const ask=(text,pending='',policies={})=>answer({db,text,pending,policies,askModel});
const tests=[
 ['Product quick action prompts for SKU',async()=>{const r=await ask('Check product availability');assert.equal(r.pending,'PRODUCT');assert.match(r.reply,/name or SKU/);}],
 ['SKU follow-up returns recorded inventory',async()=>{const r=await ask('EC40T10','PRODUCT');assert.match(r.reply,/Recorded available quantity: 1/);assert.match(r.reply,/Moffat/);assert.equal(r.pending,'');}],
 ['Direct SKU lookup',async()=>assert.match((await ask('EC40T10')).reply,/Turbofan/)],
 ['Unknown product never fabricates stock',async()=>{const r=await ask('NOTFOUND','PRODUCT');assert.match(r.reply,/couldn’t find/);assert.equal(r.pending,'PRODUCT');}],
 ['Order quick action asks for reference',async()=>assert.equal((await ask('Check order details')).pending,'ORDER')],
 ['Order lookup returns record',async()=>assert.match((await ask('ORD-1001','ORDER')).reply,/CONFIRMED/)],
 ['Unknown order does not fabricate status',async()=>assert.match((await ask('ORD-9999','ORDER')).reply,/couldn’t find/)],
 ['Unconfigured policy does not invent terms',async()=>assert.match((await ask('What is your shipping policy?')).reply,/not been configured/)],
 ['Configured policy returned verbatim',async()=>assert.equal((await ask('How do I return rental equipment?','',{rentalReturns:'Return to the agreed depot.'})).reply,'Return to the agreed depot.')],
 ['Human handoff overrides pending lookup',async()=>assert.equal((await ask('Talk to a person','PRODUCT')).escalate,true)],
 ['Database and policy branches avoid model',async()=>assert.equal(aiCalls,0)],
 ['General question uses configured model adapter',async()=>{assert.equal((await ask('How does the workspace work?')).reply,'General guidance');assert.equal(aiCalls,1);}],
 ['General question without AI has safe fallback',async()=>assert.match((await answer({db,text:'How do I use this?',pending:'',policies:{},askModel:async()=>''})).reply,/talk to a person/)]
];let fail=0;for(const [name,test] of tests){try{await test();console.log('PASS',name)}catch(e){fail++;console.error('FAIL',name,e.message)}}console.log(`${tests.length-fail}/${tests.length} passed`);process.exitCode=fail?1:0;
