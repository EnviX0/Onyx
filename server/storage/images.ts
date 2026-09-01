import { mkdir,unlink,writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { del,put } from "@vercel/blob";
import { env } from "@/lib/env";

const MAX_IMAGE_BYTES=8*1024*1024;const allowed=new Set(["image/jpeg","image/png","image/webp"]);
function extension(mime:string){return mime==="image/jpeg"?"jpg":mime==="image/png"?"png":"webp"}
function hasValidSignature(bytes:Uint8Array,mime:string){if(mime==="image/jpeg")return bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;if(mime==="image/png")return bytes.slice(0,8).every((value,index)=>value===[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a][index]);if(mime==="image/webp")return new TextDecoder().decode(bytes.slice(0,4))==="RIFF"&&new TextDecoder().decode(bytes.slice(8,12))==="WEBP";return false}
export async function validateImage(file:File){if(!allowed.has(file.type))throw new Error("IMAGE_TYPE_NOT_ALLOWED");if(file.size<12||file.size>MAX_IMAGE_BYTES)throw new Error("IMAGE_SIZE_INVALID");const bytes=new Uint8Array(await file.arrayBuffer());if(!hasValidSignature(bytes,file.type))throw new Error("IMAGE_SIGNATURE_INVALID");return bytes}
export interface MalwareScanner{scan(bytes:Uint8Array):Promise<{safe:boolean;status:string}>}
export class NotConfiguredMalwareScanner implements MalwareScanner{async scan(){return{safe:true,status:"NOT_CONFIGURED"}}}
export interface ImageStorage{store(key:string,bytes:Uint8Array,mimeType:string):Promise<{url:string;storageKey:string}>;remove(storageKey:string):Promise<void>}
class VercelBlobImageStorage implements ImageStorage{async store(key:string,bytes:Uint8Array,mimeType:string){const result=await put(key,Buffer.from(bytes),{access:"public",contentType:mimeType,addRandomSuffix:false,token:env.BLOB_READ_WRITE_TOKEN});return{url:result.url,storageKey:result.url}}async remove(storageKey:string){await del(storageKey,{token:env.BLOB_READ_WRITE_TOKEN})}}
class DevelopmentImageStorage implements ImageStorage{async store(key:string,bytes:Uint8Array){if(process.env.NODE_ENV==="production")throw new Error("PRODUCTION_IMAGE_STORAGE_NOT_CONFIGURED");const target=path.join(process.cwd(),"public","uploads",key);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes,{flag:"wx"});return{url:`/uploads/${key}`,storageKey:key}}async remove(storageKey:string){if(process.env.NODE_ENV==="production")throw new Error("PRODUCTION_IMAGE_STORAGE_NOT_CONFIGURED");await unlink(path.join(process.cwd(),"public","uploads",storageKey)).catch(()=>undefined)}}
export const imageStorage:ImageStorage=env.BLOB_READ_WRITE_TOKEN?new VercelBlobImageStorage():new DevelopmentImageStorage();
export const malwareScanner:MalwareScanner=new NotConfiguredMalwareScanner();
export function imageKey(quoteId:string,mime:string){return `quotes/${quoteId}/${randomUUID()}.${extension(mime)}`}
