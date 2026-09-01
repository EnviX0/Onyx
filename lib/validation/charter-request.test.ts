import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { charterRequestSchema } from "./charter-request";

const airport=(code:string)=>({originalInput:code,code,name:`${code} Airport`,city:"Test",latitude:43,longitude:-79});
const valid={firstName:"Ava",lastName:"Test",email:"ava@example.test",phone:"4165550100",companyName:"",preferredContactMethod:"EMAIL",tripType:"ONE_WAY",legs:[{departure:airport("YYZ"),arrival:airport("TEB"),departureDate:"2099-01-01",departureTime:"09:00",timeFlexibilityMinutes:60}],adults:1,children:0,infants:0,aircraftPreference:"NO_PREFERENCE",baggageDetails:"",oversizedBaggage:false,sportsEquipment:"",petDetails:"",cateringRequired:false,wifiRequired:false,groundTransportationRequired:false,accessibilityDetails:"",nearbyAirportsAllowed:false,emptyLegAllowed:false,specialRequests:"",termsAccepted:true,privacyAccepted:true,contactConsent:true,marketingConsent:false,honeypot:""};
describe("charter request validation",()=>{it("accepts a complete request",()=>assert.equal(charterRequestSchema.safeParse(valid).success,true));it("rejects honeypot spam and inconsistent trips",()=>assert.equal(charterRequestSchema.safeParse({...valid,honeypot:"bot",tripType:"ROUND_TRIP"}).success,false));});
