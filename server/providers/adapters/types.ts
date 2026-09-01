import type { IntegrationType } from "@prisma/client";
export type DistributionPayload={distributionId:string;requestNumber:string;route:string;dates:string;passengers:number;aircraftPreference:string;requirements:string;quoteDeadline:Date};
export type AdapterSendResult={status:"SENT"|"DELIVERED"|"AWAITING_MANUAL_SUBMISSION";providerReference?:string;message:string};
export interface ProviderAdapter{type:IntegrationType;validateConfiguration(organizationId:string):Promise<void>;testConnection(organizationId:string):Promise<void>;sendRequest(payload:DistributionPayload):Promise<AdapterSendResult>;checkRequestStatus(distributionId:string):Promise<string>;parseQuoteResponse(input:unknown):Promise<never>;cancelRequest(distributionId:string):Promise<void>}
