// Creates an administrator: npm run admin:create -- person@example.com
// The password is typed at a hidden prompt so it never reaches shell history or logs.
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

function askHidden(question: string) {
  return new Promise<string>((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY) return reject(new Error("Run this command in a terminal so the password can be typed privately."));
    // Hide typing before the prompt appears, so nothing typed early is shown.
    input.setRawMode(true);
    process.stdout.write(question);
    input.setEncoding("utf8");
    input.resume();
    let value = "";
    const finish = () => { input.setRawMode(false); input.pause(); input.off("data", read); process.stdout.write("\n"); };
    const read = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\r" || character === "\n") { finish(); return resolve(value); }
        if (character === "\u0003") { finish(); return reject(new Error("Cancelled.")); }
        if (character === "\u007f") value = value.slice(0, -1);
        else if (character >= " ") value += character;
      }
    };
    input.on("data", read);
  });
}

async function main() {
  const email = z.string().trim().toLowerCase().email().safeParse(process.argv[2]);
  if (!email.success) throw new Error("Give an email address: npm run admin:create -- person@example.com");
  if (await prisma.user.findUnique({ where: { email: email.data } })) throw new Error(`${email.data} already has an account. Nothing was changed.`);
  const database = new URL(process.env.DATABASE_URL!);
  console.info(`Creating administrator ${email.data} in ${database.pathname.slice(1)} on ${database.hostname}.`);

  const password = await askHidden("Password (at least 12 characters, hidden as you type): ");
  // Sign-in rejects anything shorter than 12; bcrypt ignores everything past 72 bytes.
  if (password.length < 12) throw new Error("That password is shorter than 12 characters. Nothing was created.");
  if (Buffer.byteLength(password) > 72) throw new Error("That password is too long. Nothing was created.");
  if (password !== (await askHidden("Type it again: "))) throw new Error("The passwords did not match. Nothing was created.");

  const passwordHash = await hash(password, 12);
  await prisma.$transaction(async (transaction) => {
    const organization = (await transaction.organization.findFirst({ where: { organizationType: "ADMIN" }, orderBy: { createdAt: "asc" } })) ??
      (await transaction.organization.create({ data: { legalName: "Onyx Jets", displayName: "Onyx Jets", organizationType: "ADMIN", approved: true } }));
    const user = await transaction.user.create({ data: { name: email.data.split("@")[0], email: email.data, passwordHash, role: "ADMIN", organizationId: organization.id } });
    await transaction.auditLog.create({ data: { action: "ADMIN_CREATED_BY_SCRIPT", entityType: "User", entityId: user.id } });
  });
  console.info(`Done. ${email.data} can now sign in as an administrator.`);
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "The account could not be created."); process.exitCode = 1; }).finally(() => prisma.$disconnect());
