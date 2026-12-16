import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import multer from 'multer';
import {z,ZodError} from 'zod';
import {auth,admin,login} from './auth.js';
import {domains,event,parseId} from './domain.js';
import {repositories} from './repositories/index.js';
import * as integrations from './integrations/index.js';
import * as storage from './storage.js';
import {supportRoutes} from './support/routes.js';
import {workspaceRoutes} from './workspace.js';
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
export function createApp(db){
 const app=express(), repo=repositories(db);
 app.disable('x-powered-by');app.use(helmet(),cors({origin:process.env.FRONTEND_ORIGIN||'http://127.0.0.1:3000'}),express.json({limit:'256kb'}),rateLimit({windowMs:60000,limit:200}));
 app.get('/health',wrap(async(req,res)=>{await db.$queryRaw`SELECT 1`;res.json({status:'ok'});}));
 app.post('/api/auth/login',rateLimit({windowMs:60000,limit:10}),wrap(async(req,res)=>res.json(await login(db,req.body))));
 app.use('/api',auth);
 app.use('/api/support',supportRoutes(db));
 app.use('/api',workspaceRoutes(db));
 app.get('/api/me',wrap(async(req,res)=>{const u=await repo.user.findUniqueOrThrow({where:{id:Number(req.user.sub)},select:{id:true,name:true,email:true,role:true}});res.json(u);}));
 app.get('/api/dashboard',wrap(async(req,res)=>{const [customers,products,orders,openTasks,paid,orderGroups,recent]=await Promise.all([repo.customer.count(),repo.product.count(),repo.order.count(),repo.task.count({where:{status:{not:'DONE'}}}),repo.invoice.aggregate({where:{status:'PAID'},_sum:{amountCents:true}}),repo.order.groupBy({by:['status'],_count:{_all:true}}),repo.order.findMany({take:6,orderBy:{id:'desc'}})]);res.json({customers,products,orders,openTasks,paidCents:paid._sum.amountCents||0,orderGroups,recent});}));
 for(const [path,{model,schema}] of Object.entries(domains)){
  const url='/api/'+path;
  app.get(url,wrap(async(req,res)=>{const page=z.coerce.number().int().min(1).max(100000).default(1).parse(req.query.page),limit=z.coerce.number().int().min(1).max(100).default(25).parse(req.query.limit);const [items,total]=await db.$transaction([repo[model].findMany({skip:(page-1)*limit,take:limit,orderBy:{id:'desc'}}),repo[model].count()]);res.json({items,total,page,limit});}));
  app.get(url+'/:id',wrap(async(req,res)=>res.json(await repo[model].findUniqueOrThrow({where:{id:parseId(req.params.id)}}))));
  app.post(url,wrap(async(req,res)=>{const data=schema.parse(req.body);const item=await db.$transaction(async tx=>{const item=await repositories(tx)[model].create({data});await event(tx,path,{action:'created',id:item.id});return item;});res.status(201).json(item);}));
  app.put(url+'/:id',wrap(async(req,res)=>{const data=schema.parse(req.body),id=parseId(req.params.id);const item=await db.$transaction(async tx=>{const item=await repositories(tx)[model].update({where:{id},data});await event(tx,path,{action:'updated',id});return item;});res.json(item);}));
  app.delete(url+'/:id',admin,wrap(async(req,res)=>{const id=parseId(req.params.id);await db.$transaction(async tx=>{await repositories(tx)[model].delete({where:{id}});await event(tx,path,{action:'deleted',id});});res.sendStatus(204);}));
 }
 app.get('/api/attachments',wrap(async(req,res)=>res.json(await repo.attachment.findMany({orderBy:{id:'desc'},take:100,select:{id:true,name:true,mime:true,size:true,createdAt:true}}))));
 app.post('/api/attachments',multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1}}).single('file'),wrap(async(req,res)=>{if(!req.file)return res.status(400).json({error:'File required'});const data=await storage.save(req.file);try{const a=await db.$transaction(async tx=>{const a=await tx.attachment.create({data});await event(tx,'attachments',{action:'created',id:a.id});return a;});res.status(201).json({id:a.id,name:a.name});}catch(e){await storage.remove(data).catch(console.error);throw e;}}));
 app.get('/api/attachments/:id/download',wrap(async(req,res)=>{const a=await repo.attachment.findUniqueOrThrow({where:{id:parseId(req.params.id)}});res.attachment(a.name).type(a.mime).send(await storage.load(a));}));
 app.get('/api/integrations',admin,wrap(async(req,res)=>res.json(await integrations.integrationStatus())));
 app.get('/api/integrations/shopify',admin,wrap(async(req,res)=>res.json(await integrations.shopify())));
 app.get('/api/integrations/xero',admin,wrap(async(req,res)=>res.json(await integrations.xero())));
 app.post('/api/integrations/twilio',admin,wrap(async(req,res)=>res.json(await integrations.twilio(z.object({to:z.string().regex(/^\+[1-9]\d{7,14}$/),message:z.string().min(1).max(500)}).parse(req.body)))));
 app.post('/api/integrations/openai',admin,wrap(async(req,res)=>res.json(await integrations.openai(z.object({prompt:z.string().min(1).max(4000)}).parse(req.body)))));
 app.use((req,res)=>res.status(404).json({error:'Route not found'}));
 app.use((e,req,res,next)=>{if(res.headersSent)return next(e);const status=e instanceof ZodError||e instanceof multer.MulterError||e.code==='P2003'?400:e.code==='P2002'?409:e.code==='P2025'?404:e.status||500;if(status>=500)console.error(e.name,e.code||'');res.status(status).json({error:status===500?'Internal server error':e instanceof ZodError?e.issues.map(x=>`${x.path.join('.')}: ${x.message}`).join('; '):e.code==='P2002'?'Duplicate record':e.code==='P2003'?'Related record missing or in use':e.code==='P2025'?'Record not found':e.message});});
 return app;
}
