import { createHash,randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

const hash=(token:string)=>createHash("sha256").update(token).digest("hex");
export async function createCustomerAccessToken(charterRequestId:string,expiresAt:Date){const token=randomBytes(32).toString("base64url");await prisma.$transaction([prisma.customerAccessToken.updateMany({where:{charterRequestId,revokedAt:null},data:{revokedAt:new Date()}}),prisma.customerAccessToken.create({data:{charterRequestId,hashedToken:hash(token),expiresAt}})]);return token}
export async function verifyCustomerAccessToken(token:string){if(token.length<40||token.length>100)return null;const record=await prisma.customerAccessToken.findUnique({where:{hashedToken:hash(token)}});if(!record||record.revokedAt||record.expiresAt<=new Date())return null;await prisma.customerAccessToken.update({where:{id:record.id},data:{lastAccessedAt:new Date()}});return record}
