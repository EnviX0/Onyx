import { z } from "zod";

const environmentSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgresql://"),
  AUTH_SECRET: z.string().min(32),
  AUTH_TRUST_HOST: z.enum(["true", "false"]).default("true"),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_RECEIVING_API_KEY: z.string().min(1).optional(),
  RESEND_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  EMAIL_FROM: z.string().min(3).default("Onyx Jets <quotes@example.com>"),
  ADMIN_NOTIFICATION_EMAIL: z.string().email().default("operations@example.com"),
  SUBMISSION_HASH_SECRET: z.string().min(32).optional(),
  PROVIDER_ENCRYPTION_KEY: z.string().optional().refine((value) => !value || Buffer.from(value, "base64").length === 32, "PROVIDER_ENCRYPTION_KEY must decode to exactly 32 bytes."),
  APP_URL: z.string().url().default("http://localhost:3000"),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
});

export const env = environmentSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
  RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
  RESEND_RECEIVING_API_KEY: process.env.RESEND_RECEIVING_API_KEY || undefined,
  RESEND_WEBHOOK_SECRET: process.env.RESEND_WEBHOOK_SECRET || undefined,
  EMAIL_FROM: process.env.EMAIL_FROM,
  ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL,
  SUBMISSION_HASH_SECRET: process.env.SUBMISSION_HASH_SECRET,
  PROVIDER_ENCRYPTION_KEY: process.env.PROVIDER_ENCRYPTION_KEY,
  APP_URL: process.env.APP_URL,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN || undefined,
});
