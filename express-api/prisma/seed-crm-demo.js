import 'dotenv/config';import {db} from '../src/db.js';import {seedCrmDemo} from './crm-demo.js';
try{if(process.env.NODE_ENV==='production')throw new Error('Demo data cannot be seeded in production');await seedCrmDemo(db);console.log('CRM demo data added; existing data retained.')}finally{await db.$disconnect()}
