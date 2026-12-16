// The model is never used to infer stock, order details or policies.
export function detectIntent(text, pending = '') {
 const q=text.trim().toLowerCase();
 if (/^(hi|hello|hey|thanks|thank you)[!. ]*$/.test(q)) return 'GREETING';
 if (/shipping|delivery policy|freight/.test(q)) return 'SHIPPING';
 if (/return.*rental|rental.*return|return policy|return equipment/.test(q)) return 'RETURNS';
 if (/talk to (a )?(person|human)|human support|speak to/.test(q)) return 'HUMAN';
 if (/check product availability|product availability|in stock|stock level|sku|availability|available/.test(q)) return 'PRODUCT';
 if (/order details|order status|track.*order|my order|\bord-\w+/i.test(q)) return 'ORDER';
 return pending || 'GENERAL';
}
export function lookupTerm(text, kind){
 const q=text.trim();
 if(kind==='ORDER'){
  const ref=q.match(/\bORD-[\w-]+\b/i)?.[0];
  if(ref)return ref;
  return q.replace(/^(please\s+)?(check|track|show|find)\s*/i,'').replace(/^(my\s+)?order\s*(details|status)?\s*[:#-]?\s*/i,'').trim();
 }
 return q.replace(/^(please\s+)?(check|show|find)\s*/i,'').replace(/^(product\s+)?(availability|stock level)\s*(of|for)?\s*[:#-]?\s*/i,'').replace(/^sku\s*[:#-]?\s*/i,'').replace(/\s+(in stock|available)\??$/i,'').trim();
}
export function formatProduct(p){
 return [ `${p.name} — SKU: ${p.sku}`,p.brand&&`Brand: ${p.brand}`,p.category&&`Category: ${p.category}`,p.details,`Recorded available quantity: ${p.stock}`,p.stock>0?'In stock (recorded inventory).':'Out of stock (recorded inventory).',`Last updated: ${new Date(p.updatedAt).toISOString()}`, 'Rental availability for a specific date is not confirmed by stock alone.' ].filter(Boolean).join('\n');
}
export async function answer({db,text,pending,policies,askModel}){
 let intent=detectIntent(text,pending);
 if(intent==='GENERAL'&&/^[a-z0-9][a-z0-9-]{1,60}$/i.test(text.trim())){const exact=await db.product.findUnique({where:{sku:text.trim().toUpperCase()}});if(exact)return {reply:formatProduct(exact),pending:'',escalate:false};}
 const result=(reply,next='',escalate=false)=>({reply,pending:next,escalate});
 if(intent==='GREETING')return result('Hi! I’m the LexiApp support assistant. I can check products, order details, shipping and rental-return policies.',pending);
 if(intent==='HUMAN')return result('Your conversation has been queued for the support team. A staff member can reply from the support inbox.','',true);
 if(intent==='SHIPPING'||intent==='RETURNS'){
  const policy=intent==='SHIPPING'?policies.shipping:policies.rentalReturns;
  return result(policy?.trim()||'This policy has not been configured in LexiApp. I don’t want to give you inaccurate information. Please use Talk to a person for assistance.');
 }
 if(intent==='PRODUCT'){
  const term=lookupTerm(text,'PRODUCT');
  if(!term||/^(check product availability|product availability|in stock|availability|available|stock|product)$/i.test(term))return result('Please enter the product name or SKU to check availability.','PRODUCT');
  const exact=await db.product.findUnique({where:{sku:term.toUpperCase()}});
  const products=exact?[exact]:await db.product.findMany({where:{OR:[{sku:{contains:term}},{name:{contains:term}}]},take:5});
  if(!products.length)return result('I couldn’t find a matching product in the LexiApp catalogue. Try another product name or SKU.','PRODUCT');
  return result(products.map(formatProduct).join('\n\n'));
 }
 if(intent==='ORDER'){
  const term=lookupTerm(text,'ORDER');
  if(!term||/^(check order details|order details|order status|my order)$/i.test(term))return result('Please enter the order reference (for example ORD-1001).','ORDER');
  const ref=term.toUpperCase();
  const order=await db.order.findUnique({where:{reference:ref},select:{reference:true,status:true,amountCents:true,updatedAt:true}});
  if(!order)return result('I couldn’t find that order reference in LexiApp. Please check the reference and try again.','ORDER');
  return result(`Order ${order.reference}\nStatus: ${order.status}\nAmount: AUD ${(order.amountCents/100).toFixed(2)}\nLast updated: ${order.updatedAt.toISOString()}`);
 }
 // Only general questions are sent to the optional AI provider; no database records are sent.
 const reply=await askModel(text);
 return result(reply||'I can help with product availability, order details, shipping and rental returns. For other questions, please talk to a person.');
}
