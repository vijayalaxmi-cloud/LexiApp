import express from 'express';
import {z} from 'zod';
import {rateLimit} from 'express-rate-limit';
import {readFile} from 'node:fs/promises';
import {admin} from '../auth.js';
import {parseId} from '../domain.js';
import {answer} from './answer.js';
import {askModel} from './model.js';
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
const fail=(message,status=404)=>Object.assign(new Error(message),{status});
const textSchema=z.object({text:z.string().trim().min(1).max(1500)}).strict();
const publicConversation={id:true,title:true,status:true,createdAt:true,updatedAt:true};
const include={messages:{orderBy:{id:'asc'}}};
const welcome='Hi, I’m the LexiApp support assistant. How can I help you today?';
export function supportRoutes(db){
 const router=express.Router();
 const owner=req=>Number(req.user.sub);
 async function own(req,tx=db){const c=await tx.supportConversation.findFirst({where:{id:parseId(req.params.id),ownerId:owner(req)}});if(!c)throw fail('Conversation not found');return c;}
 router.get('/conversations',wrap(async(req,res)=>res.json(await db.supportConversation.findMany({where:{ownerId:owner(req)},select:publicConversation,orderBy:{updatedAt:'desc'},take:50}))));
 router.post('/conversations',rateLimit({windowMs:60000,limit:15}),wrap(async(req,res)=>res.status(201).json(await db.supportConversation.create({data:{ownerId:owner(req),messages:{create:{role:'ASSISTANT',text:welcome}}},include}))));
 router.get('/conversations/:id',wrap(async(req,res)=>{const c=await own(req);res.json(await db.supportConversation.findUnique({where:{id:c.id},include}));}));
 router.post('/conversations/:id/messages',rateLimit({windowMs:60000,limit:20}),wrap(async(req,res)=>{
  const {text}=textSchema.parse(req.body),c=await own(req);
  if(c.status!=='OPEN')throw fail('Start a new chat or wait for support.',409);
  const count=await db.supportMessage.count({where:{conversationId:c.id}});if(count>=100)throw fail('Conversation limit reached. Start a new chat.',409);
  const policies=JSON.parse(await readFile(new URL('../../config/support-policies.json',import.meta.url),'utf8'));
  const result=await answer({db,text,pending:c.pending,policies,askModel});
  const updated=await db.$transaction(async tx=>{
   const changed=await tx.supportConversation.updateMany({where:{id:c.id,ownerId:owner(req),status:'OPEN',updatedAt:c.updatedAt},data:{title:c.title==='New conversation'?text.slice(0,65):c.title,pending:result.pending,status:result.escalate?'ESCALATED':'OPEN',updatedAt:new Date()}});
   if(changed.count!==1)throw fail('Conversation changed. Refresh and retry.',409);
   await tx.supportMessage.createMany({data:[{conversationId:c.id,role:'USER',text},{conversationId:c.id,role:'ASSISTANT',text:result.reply}]});
   return tx.supportConversation.findUnique({where:{id:c.id},include});
  });res.json(updated);
 }));
 router.patch('/conversations/:id/status',wrap(async(req,res)=>{
  const {status}=z.object({status:z.enum(['ESCALATED','RESOLVED'])}).strict().parse(req.body);
  const c=await own(req);if(c.status==='RESOLVED')throw fail('Conversation already resolved',409);
  res.json(await db.supportConversation.update({where:{id:c.id},data:{status,pending:''},include}));
 }));
 router.patch('/conversations/:id/messages/:messageId/feedback',wrap(async(req,res)=>{
  const c=await own(req),{feedback}=z.object({feedback:z.enum(['YES','NO'])}).strict().parse(req.body);
  const result=await db.supportMessage.updateMany({where:{id:parseId(req.params.messageId),conversationId:c.id,role:'ASSISTANT'},data:{feedback}});if(!result.count)throw fail('Message not found');res.json({feedback});
 }));
 router.get('/inbox',admin,wrap(async(req,res)=>res.json(await db.supportConversation.findMany({where:{status:{in:['ESCALATED','RESOLVED']}},select:publicConversation,orderBy:{updatedAt:'desc'},take:100}))));
 router.get('/inbox/:id',admin,wrap(async(req,res)=>res.json(await db.supportConversation.findUniqueOrThrow({where:{id:parseId(req.params.id),status:{in:['ESCALATED','RESOLVED']}},include}))));
 router.post('/inbox/:id/reply',admin,wrap(async(req,res)=>{
  const {text}=textSchema.parse(req.body),id=parseId(req.params.id);
  res.json(await db.$transaction(async tx=>{const updated=await tx.supportConversation.updateMany({where:{id,status:'ESCALATED'},data:{updatedAt:new Date()}});if(!updated.count)throw fail('Open support request not found');await tx.supportMessage.create({data:{conversationId:id,role:'AGENT',text}});return tx.supportConversation.findUnique({where:{id},include});}));
 }));
 router.patch('/inbox/:id/resolve',admin,wrap(async(req,res)=>{const id=parseId(req.params.id);const updated=await db.supportConversation.updateMany({where:{id,status:'ESCALATED'},data:{status:'RESOLVED'}});if(!updated.count)throw fail('Open support request not found');res.json({status:'RESOLVED'});}));
 return router;
}
