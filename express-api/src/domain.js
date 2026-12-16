import { z } from 'zod';
import sanitize from 'sanitize-html';
const text = z.string().trim().min(1).max(200);
const money = z.number().int().min(0).max(1000000000);
const customerId = z.number().int().positive();
const status = (...values) => z.enum(values);
const cleanHtml = value => sanitize(value, {allowedTags:['p','br','strong','em','ul','ol','li','h2','h3','a'],allowedAttributes:{a:['href']},allowedSchemes:['https','http','mailto']});
export const domains = {
 customers: {model:'customer',schema:z.object({name:text,email:z.string().email().max(254),company:z.string().max(200),status:status('ACTIVE','INACTIVE')}).strict()},
 products: {model:'product',schema:z.object({name:text,sku:text,priceCents:money,stock:z.number().int().min(0).max(1000000),brand:z.string().max(150).optional(),category:z.string().max(150).optional(),details:z.string().max(3000).optional()}).strict()},
 orders: {model:'order',schema:z.object({reference:text,customerId,amountCents:money,status:status('PENDING','CONFIRMED','FULFILLED','CANCELLED')}).strict()},
 invoices: {model:'invoice',schema:z.object({reference:text,customerId,amountCents:money,status:status('DRAFT','SENT','PAID','VOID')}).strict()},
 tasks: {model:'task',schema:z.object({title:text,description:z.string().max(20000).transform(cleanHtml),dueAt:z.string().datetime({offset:true}).transform(s=>new Date(s)),status:status('OPEN','DONE','OVERDUE')}).strict()}
};
export function parseId(value) { const id=Number(value); if(!Number.isSafeInteger(id)||id<1) throw Object.assign(new Error('Invalid ID'),{status:400}); return id; }
export const event = (tx, topic, payload) => tx.event.create({data:{topic,payload:JSON.stringify(payload)}});
