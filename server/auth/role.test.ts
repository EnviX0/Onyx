import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { isRoleAllowed } from "./role";
describe("role authorization",()=>{it("permits only explicitly allowed roles",()=>{assert.equal(isRoleAllowed("ADMIN",["ADMIN"]),true);assert.equal(isRoleAllowed("PROVIDER",["ADMIN"]),false);assert.equal(isRoleAllowed("CUSTOMER",["ADMIN","PROVIDER"]),false)});it("rejects missing roles",()=>assert.equal(isRoleAllowed(undefined,["ADMIN"]),false))});
