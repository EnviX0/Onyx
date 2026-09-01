import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { imageStorage } from "@/server/storage/images";
describe("development image storage integration",()=>{it("stores and removes an isolated test image",async()=>{if(process.env.BLOB_READ_WRITE_TOKEN)return;const key=`phase6-test/${Date.now()}.png`;const bytes=new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]);const stored=await imageStorage.store(key,bytes,"image/png");assert.equal(stored.url,`/uploads/${key}`);await imageStorage.remove(stored.storageKey)})});
