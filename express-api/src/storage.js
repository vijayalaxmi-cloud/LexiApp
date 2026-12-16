import { randomUUID } from 'node:crypto';
import {mkdir,writeFile,readFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {BlobServiceClient} from '@azure/storage-blob';
import {secret} from './integrations/index.js';
const folder=resolve('uploads');
async function container(){const connection=await secret('AZURE_STORAGE_CONNECTION_STRING');if(!connection)return null;const c=BlobServiceClient.fromConnectionString(connection).getContainerClient(process.env.AZURE_STORAGE_CONTAINER||'lexiapp-private');await c.createIfNotExists();return c;}
export async function save(file){const b=file.buffer;const mime=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':b.subarray(0,5).toString()==='%PDF-'?'application/pdf':null;if(!mime||mime!==file.mimetype)throw Object.assign(new Error('Only PNG, JPEG and PDF files accepted'),{status:400});const key=randomUUID();const c=await container();if(c)await c.getBlockBlobClient(key).uploadData(b,{blobHTTPHeaders:{blobContentType:mime}});else{await mkdir(folder,{recursive:true});await writeFile(resolve(folder,key),b,{flag:'wx'});}return {key,name:file.originalname.slice(0,200),mime,size:b.length,storage:c?'azure':'local'};}
export async function load(a){if(a.storage==='local')return readFile(resolve(folder,a.key));const c=await container();if(!c)throw new Error('Azure storage unavailable');return c.getBlockBlobClient(a.key).downloadToBuffer();}
export async function remove(a){if(a.storage==='local')return unlink(resolve(folder,a.key));const c=await container();if(!c)throw new Error('Azure storage unavailable');return c.getBlockBlobClient(a.key).deleteIfExists();}
