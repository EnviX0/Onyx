"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { customerActionNotificationEmail,emailTransport,selectionConfirmationEmail } from "@/server/email/service";
import { verifyCustomerAccessToken } from "@/server/security/customer-token";
import { consumeRateLimit } from "@/server/security/rate-limit";

const details=z.string().trim().max(3000);
async function access(formData:FormData){const token=String(formData.get("token")||"");const record=await verifyCustomerAccessToken(token);if(!record)redirect("/compare/invalid");const values=await headers();const ip=values.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";const ipHash=createHash("sha256").update(`${env.SUBMISSION_HASH_SECRET||env.AUTH_SECRET}:${ip}`).digest("hex");if(!await consumeRateLimit(`customer-action:${ipHash}`,10,60))redirect(`/compare/${token}?error=rate-limit`);return{token,record,ipHash}}
export async function selectCustomerOption(formData:FormData){const verified=await access(formData);const optionCode=String(formData.get("optionCode")||"");const additionalDetails=details.safeParse(formData.get("additionalDetails")||"");if(!additionalDetails.success)redirect(`/compare/${verified.token}?error=details`);const quote=await prisma.quote.findFirst({where:{customerOptionCode:optionCode,charterRequestId:verified.record.charterRequestId,status:"PUBLISHED",priceBasis:"OPERATOR_CONFIRMED",validUntil:{gt:new Date()},customerTotalPrice:{not:null}},include:{charterRequest:true}});if(!quote)redirect(`/compare/${verified.token}?error=unavailable`);const existing=await prisma.customerInteraction.findFirst({where:{charterRequestId:quote.charterRequestId,interactionType:"SELECTION"}});if(existing)redirect(`/compare/${verified.token}/selected`);await prisma.$transaction([prisma.quote.update({where:{id:quote.id},data:{status:"SELECTED"}}),prisma.charterRequest.update({where:{id:quote.charterRequestId},data:{status:"CLOSED"}}),prisma.customerInteraction.create({data:{charterRequestId:quote.charterRequestId,quoteId:quote.id,interactionType:"SELECTION",additionalDetails:additionalDetails.data||null,ipAddressHash:verified.ipHash}}),prisma.customerAccessToken.updateMany({where:{charterRequestId:quote.charterRequestId,revokedAt:null},data:{revokedAt:new Date()}}),prisma.auditLog.create({data:{action:"CUSTOMER_QUOTE_SELECTED",entityType:"Quote",entityId:quote.id,newData:{requestNumber:quote.charterRequest.requestNumber,customerTotal:quote.customerTotalPrice!.toString()}}})]);const aircraft=`${quote.aircraftManufacturer} ${quote.aircraftModel}`;await Promise.all([emailTransport.send(selectionConfirmationEmail({to:quote.charterRequest.customerEmail,name:quote.charterRequest.customerFirstName,requestNumber:quote.charterRequest.requestNumber,aircraft,price:`${quote.currency} ${quote.customerTotalPrice}`})),emailTransport.send(customerActionNotificationEmail({to:env.ADMIN_NOTIFICATION_EMAIL,requestNumber:quote.charterRequest.requestNumber,action:"selection",details:`${aircraft} · ${quote.currency} ${quote.customerTotalPrice}`}))]);redirect(`/compare/${verified.token}/selected`)}
export async function requestCustomerCallback(formData:FormData){const verified=await access(formData);const additionalDetails=details.safeParse(formData.get("additionalDetails")||"");if(!additionalDetails.success||additionalDetails.data.length<3)redirect(`/compare/${verified.token}?error=details`);const request=await prisma.charterRequest.findUniqueOrThrow({where:{id:verified.record.charterRequestId}});await prisma.$transaction([prisma.customerInteraction.create({data:{charterRequestId:request.id,interactionType:"CALLBACK_REQUEST",additionalDetails:additionalDetails.data,ipAddressHash:verified.ipHash}}),prisma.auditLog.create({data:{action:"CUSTOMER_CALLBACK_REQUESTED",entityType:"CharterRequest",entityId:request.id,newData:{requestNumber:request.requestNumber}}})]);await emailTransport.send(customerActionNotificationEmail({to:env.ADMIN_NOTIFICATION_EMAIL,requestNumber:request.requestNumber,action:"callback request",details:additionalDetails.data}));redirect(`/compare/${verified.token}?callback=requested`)}

// Estimates cannot be selected: the customer asks for a firm price and the request stays open.
export async function requestFirmQuote(formData: FormData) {
  const verified = await access(formData);
  const additionalDetails = details.safeParse(formData.get("additionalDetails") || "");
  if (!additionalDetails.success) redirect(`/compare/${verified.token}?error=details`);
  const quote = await prisma.quote.findFirst({
    where: { customerOptionCode: String(formData.get("optionCode") || ""), charterRequestId: verified.record.charterRequestId, status: "PUBLISHED", priceBasis: "ESTIMATE", validUntil: { gt: new Date() } },
    include: { charterRequest: true },
  });
  if (!quote) redirect(`/compare/${verified.token}?error=unavailable`);
  const already = await prisma.customerInteraction.findFirst({ where: { quoteId: quote.id, interactionType: "FIRM_QUOTE_REQUEST" } });
  if (!already) {
    await prisma.$transaction([
      prisma.customerInteraction.create({ data: { charterRequestId: quote.charterRequestId, quoteId: quote.id, interactionType: "FIRM_QUOTE_REQUEST", additionalDetails: additionalDetails.data || null, ipAddressHash: verified.ipHash } }),
      prisma.auditLog.create({ data: { action: "CUSTOMER_FIRM_QUOTE_REQUESTED", entityType: "Quote", entityId: quote.id, newData: { requestNumber: quote.charterRequest.requestNumber } } }),
    ]);
    await emailTransport.send(customerActionNotificationEmail({ to: env.ADMIN_NOTIFICATION_EMAIL, requestNumber: quote.charterRequest.requestNumber, action: "firm quote request", details: `${quote.aircraftManufacturer} ${quote.aircraftModel} · estimated ${quote.currency} ${quote.customerTotalPrice}. ${additionalDetails.data}` }));
  }
  redirect(`/compare/${verified.token}?firm=requested`);
}
