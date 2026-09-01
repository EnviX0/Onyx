import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

function key() { if (!env.PROVIDER_ENCRYPTION_KEY) throw new Error("PROVIDER_ENCRYPTION_KEY_NOT_CONFIGURED"); return Buffer.from(env.PROVIDER_ENCRYPTION_KEY, "base64"); }
export function encryptSecret(value: string) { const iv=randomBytes(12); const cipher=createCipheriv("aes-256-gcm",key(),iv); const ciphertext=Buffer.concat([cipher.update(value,"utf8"),cipher.final()]); const tag=cipher.getAuthTag(); return ["v1",iv.toString("base64"),tag.toString("base64"),ciphertext.toString("base64")].join(":"); }
export function decryptSecret(value: string) { const [version,iv,tag,ciphertext]=value.split(":"); if(version!=="v1"||!iv||!tag||!ciphertext)throw new Error("INVALID_ENCRYPTED_VALUE"); const decipher=createDecipheriv("aes-256-gcm",key(),Buffer.from(iv,"base64")); decipher.setAuthTag(Buffer.from(tag,"base64")); return Buffer.concat([decipher.update(Buffer.from(ciphertext,"base64")),decipher.final()]).toString("utf8"); }
export function maskedSecret(configured: boolean){return configured?"•••••••• (saved)":"Not configured"}
