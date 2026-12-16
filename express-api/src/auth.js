import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { z } from 'zod';
export function assertConfig(){if(!process.env.JWT_SECRET || process.env.JWT_SECRET.length<32 || (process.env.NODE_ENV==='production' && process.env.JWT_SECRET.startsWith('replace-'))) throw new Error('Configure JWT_SECRET (32+ characters)');}
export const verify = token => jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256'],issuer:'lexiapp-api',audience:'lexiapp-ui'});
export function auth(req,res,next){try{req.user=verify(req.headers.authorization?.replace(/^Bearer /,''));next();}catch{res.status(401).json({error:'Authentication required'});}}
export function admin(req,res,next){if(req.user.role!=='ADMIN')return res.status(403).json({error:'Admin required'});next();}
export async function login(db,body){const {email,password}=z.object({email:z.string().email(),password:z.string().min(1).max(72)}).parse(body);const u=await db.user.findUnique({where:{email:email.toLowerCase()}});if(!u||!await bcrypt.compare(password,u.passwordHash))throw Object.assign(new Error('Invalid credentials'),{status:401});const user={id:u.id,name:u.name,email:u.email,role:u.role};return {user,token:jwt.sign({sub:String(u.id),role:u.role},process.env.JWT_SECRET,{algorithm:'HS256',issuer:'lexiapp-api',audience:'lexiapp-ui',expiresIn:'2h'})};}
