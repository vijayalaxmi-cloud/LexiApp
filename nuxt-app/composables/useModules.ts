export type Field={key:string,label:string,type?:string,options?:string[]}
const status=(...options:string[]):Field=>({key:'status',label:'Status',type:'select',options})
const customer:Field={key:'customerId',label:'Customer',type:'customer'}
const amount:Field={key:'amountCents',label:'Amount (AUD)',type:'money'}
export const modules:Record<string,{title:string,singular:string,description:string,fields:Field[]}>= {
 customers:{title:'Customers',singular:'customer',description:'Manage contacts and business relationships.',fields:[{key:'name',label:'Name'},{key:'email',label:'Email',type:'email'},{key:'company',label:'Company'},status('ACTIVE','INACTIVE')]},
 products:{title:'Products',singular:'product',description:'Maintain your catalogue and stock levels.',fields:[{key:'name',label:'Product name'},{key:'sku',label:'SKU'},{key:'priceCents',label:'Price (AUD)',type:'money'},{key:'stock',label:'Stock',type:'number'},{key:'brand',label:'Brand'},{key:'category',label:'Category'},{key:'details',label:'Specifications',type:'textarea'}]},
 orders:{title:'Orders',singular:'order',description:'Track customer orders and fulfilment.',fields:[{key:'reference',label:'Reference'},customer,amount,status('PENDING','CONFIRMED','FULFILLED','CANCELLED')]},
 invoices:{title:'Invoices',singular:'invoice',description:'Track invoice records and payment status.',fields:[{key:'reference',label:'Reference'},customer,amount,status('DRAFT','SENT','PAID','VOID')]},
 tasks:{title:'Tasks',singular:'task',description:'Organise work, deadlines and follow-ups.',fields:[{key:'title',label:'Title'},{key:'description',label:'Description',type:'rich'},{key:'dueAt',label:'Due date',type:'datetime-local'},status('OPEN','DONE','OVERDUE')]}
}
