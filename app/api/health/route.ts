import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const dynamic="force-dynamic";
export async function GET(){try{await prisma.$queryRaw`SELECT 1`;const[queued,running,deadLetter]=await Promise.all([prisma.job.count({where:{status:"QUEUED"}}),prisma.job.count({where:{status:"RUNNING"}}),prisma.job.count({where:{status:"DEAD_LETTER"}})]);const status=deadLetter>0?"degraded":"healthy";return NextResponse.json({status,checks:{database:"healthy",email:env.RESEND_API_KEY?"configured":"development-only",queue:{status:deadLetter>0?"degraded":"healthy",queued,running,deadLetter}},timestamp:new Date().toISOString()},{headers:{"Cache-Control":"no-store"}})}catch{return NextResponse.json({status:"unhealthy",checks:{database:"unhealthy"},timestamp:new Date().toISOString()},{status:503,headers:{"Cache-Control":"no-store"}})}}
