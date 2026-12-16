import 'dotenv/config';
import bcrypt from 'bcrypt';
import {db} from '../src/db.js';
import {seedCrmDemo} from './crm-demo.js';
try {
 const email=process.env.SEED_EMAIL?.toLowerCase(), password=process.env.SEED_PASSWORD;
 if(!email||!password||password.length<12||Buffer.byteLength(password)>72)throw new Error('Set SEED_EMAIL and SEED_PASSWORD (12–72 bytes)');
 await db.user.upsert({where:{email},update:{},create:{email,name:'LexiApp Admin',passwordHash:await bcrypt.hash(password,12),role:'ADMIN'}});
 if(process.env.NODE_ENV!=='production' && await db.customer.count()===0){
  await db.$transaction(async tx=>{const c=await tx.customer.create({data:{name:'Avery Morgan',email:'avery@example.test',company:'Northstar Studio'}});await tx.customer.create({data:{name:'Jordan Lee',email:'jordan@example.test',company:'Harbour Works'}});await tx.product.createMany({data:[{name:'Starter package',sku:'ST-001',priceCents:12900,stock:24},{name:'Consulting session',sku:'CS-001',priceCents:25000,stock:12}]});await tx.order.create({data:{reference:'ORD-1001',customerId:c.id,amountCents:12900,status:'CONFIRMED'}});await tx.invoice.create({data:{reference:'INV-1001',customerId:c.id,amountCents:12900,status:'PAID'}});await tx.task.create({data:{title:'Follow up with Northstar',description:'<p>Confirm next meeting.</p>',dueAt:new Date(Date.now()+86400000)}});});
 }
 if(process.env.NODE_ENV!=='production'){
  await db.product.upsert({where:{sku:'EC40T10'},update:{},create:{name:'Turbofan EC40T10 - Full Size 10 Tray Touch / Electric Combi Oven',sku:'EC40T10',brand:'Moffat',category:'Cooking Appliances',details:'Electric direct steam version. 10 x 1/1 GN tray capacity; 10 x 600mm x 400mm tray capacity; 70mm tray spacing; 777mm wide; 14.5kW heating power; 2 speed fan; 7-inch LCD touch screen. Demo catalogue record from the design reference.',priceCents:0,stock:1}});
  if(await db.pipelineItem.count()===0)await seedCrmDemo(db);
 }
 console.log('Seed complete');
}finally{await db.$disconnect();}
