import assert from "node:assert/strict";
import { after,describe,it } from "node:test";
import { prisma } from "@/lib/prisma";
import { normalizeQuoteFields } from "@/server/quotes/normalization";
import { calculateCustomerTotal } from "@/server/quotes/pricing";

const rollback="PHASE_8_ROLLBACK";

describe("administrator quote review integration",()=>{
  after(()=>prisma.$disconnect());
  it("persists normalized pricing, approval, publication, and audit history atomically",async()=>{
    const quote=await prisma.quote.findFirstOrThrow({where:{status:{in:["SUBMITTED","UNDER_REVIEW","APPROVED","PUBLISHED"]}},orderBy:{createdAt:"desc"}});
    const admin=await prisma.user.findFirstOrThrow({where:{role:"ADMIN"}});
    const normalized=normalizeQuoteFields({currency:quote.currency,aircraftCategory:quote.aircraftCategory,aircraftManufacturer:quote.aircraftManufacturer,aircraftModel:quote.aircraftModel,tailNumber:quote.tailNumber,baggageCapacity:quote.baggageCapacity,includedServices:quote.includedServices,excludedServices:quote.excludedServices,cancellationPolicy:quote.cancellationPolicy,customerVisibleNotes:quote.customerVisibleNotes,internalAdminNotes:"PHASE 8 TRANSACTION TEST"});
    const customerTotal=calculateCustomerTotal(quote.totalProviderPrice,"PERCENTAGE","12.5","199.95");
    await assert.rejects(prisma.$transaction(async transaction=>{
      const reviewed=await transaction.quote.update({where:{id:quote.id},data:{currency:normalized.currency,aircraftCategory:normalized.aircraftCategory,aircraftManufacturer:normalized.aircraftManufacturer,aircraftModel:normalized.aircraftModel,tailNumber:normalized.tailNumber,baggageCapacity:normalized.baggageCapacity,includedServices:normalized.includedServices,excludedServices:normalized.excludedServices,cancellationPolicy:normalized.cancellationPolicy,customerVisibleNotes:normalized.customerVisibleNotes,internalAdminNotes:normalized.internalAdminNotes,normalizationWarnings:normalized.warnings,normalizationSource:"ADMIN_REVIEW",normalizedAt:new Date(),markupType:"PERCENTAGE",markupValue:"12.5",customerServiceFee:"199.95",customerTotalPrice:customerTotal,status:"UNDER_REVIEW"}});
      assert.equal(reviewed.customerTotalPrice?.toString(),customerTotal.toString());
      const approved=await transaction.quote.update({where:{id:quote.id},data:{status:"APPROVED",approvedAt:new Date()}});
      assert.equal(approved.status,"APPROVED");
      const published=await transaction.quote.update({where:{id:quote.id},data:{status:"PUBLISHED",publishedAt:new Date()}});
      assert.equal(published.status,"PUBLISHED");
      await transaction.auditLog.createMany({data:[{userId:admin.id,action:"QUOTE_PRICING_CHANGED",entityType:"Quote",entityId:quote.id,newData:{customerTotal:customerTotal.toString()}},{userId:admin.id,action:"QUOTE_APPROVED",entityType:"Quote",entityId:quote.id},{userId:admin.id,action:"QUOTE_PUBLISHED",entityType:"Quote",entityId:quote.id}]});
      assert.equal(await transaction.auditLog.count({where:{entityId:quote.id,action:{in:["QUOTE_PRICING_CHANGED","QUOTE_APPROVED","QUOTE_PUBLISHED"]}}})>=3,true);
      throw new Error(rollback);
    }),new RegExp(rollback));
  });
});
