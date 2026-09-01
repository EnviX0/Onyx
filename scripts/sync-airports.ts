import { PrismaClient } from "@prisma/client";
import { syncGlobalAirports } from "../server/airports/import";
const prisma=new PrismaClient();syncGlobalAirports(prisma).then(count=>console.info(JSON.stringify({event:"airport_sync_complete",count}))).finally(()=>prisma.$disconnect());
