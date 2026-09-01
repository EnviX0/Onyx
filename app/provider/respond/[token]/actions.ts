"use server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyProviderRequestToken } from "@/server/security/provider-token";
export async function declineProviderRequest(formData:FormData){const token=String(formData.get("token")||"");const record=await verifyProviderRequestToken(token,"RESPOND");if(!record)redirect("/provider/respond/invalid");await prisma.$transaction([prisma.requestDistribution.update({where:{id:record.requestDistributionId},data:{status:"DECLINED",declinedAt:new Date(),respondedAt:new Date()}}),prisma.providerRequestToken.updateMany({where:{requestDistributionId:record.requestDistributionId,revokedAt:null},data:{revokedAt:new Date()}}),prisma.auditLog.create({data:{action:"PROVIDER_REQUEST_DECLINED",entityType:"RequestDistribution",entityId:record.requestDistributionId,newData:{organizationId:record.requestDistribution.organizationId}}})]);redirect("/provider/respond/declined")}
