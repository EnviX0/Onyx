import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { QuoteForm } from "@/components/provider/quote-form";
import { saveAuthenticatedQuote } from "../../../actions";
export default async function NewQuote({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("PROVIDER");
  const { id } = await params;
  const [distribution, fleet] = await Promise.all([
    prisma.requestDistribution.findFirst({
      where: {
        id,
        organizationId: session.user.organizationId || "",
        quoteDeadline: { gt: new Date() },
        status: { notIn: ["CANCELLED", "DECLINED", "EXPIRED"] },
      },
      include: { charterRequest: true },
    }),
    prisma.fleetAircraft.findMany({
      where: { organizationId: session.user.organizationId || "", active: true },
      orderBy: [{ manufacturer: "asc" }, { model: "asc" }],
    }),
  ]);
  if (!distribution) notFound();
  const query = await searchParams;
  return (
    <section className="provider-quote-page">
      <a className="back-link" href={`/dashboard/provider-requests/${id}`}>
        ← {distribution.charterRequest.requestNumber}
      </a>
      <p className="eyebrow">NEW AIRCRAFT OPTION</p>
      <h1>Prepare quote</h1>
      {query.error && (
        <div className="notice error">
          Review all required fields and confirmations.
        </div>
      )}
      <QuoteForm distributionId={id} fleet={fleet} action={saveAuthenticatedQuote} />
    </section>
  );
}
