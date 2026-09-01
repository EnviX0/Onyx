import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { QuoteForm } from "@/components/provider/quote-form";
import {
  deleteAircraftImage,
  saveAuthenticatedQuote,
  uploadAircraftImage,
} from "../../../actions";
export default async function EditQuote({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; quoteId: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const session = await requireRole("PROVIDER");
  const { id, quoteId } = await params;
  const [quote, fleet] = await Promise.all([
    prisma.quote.findFirst({
      where: {
        id: quoteId,
        requestDistributionId: id,
        organizationId: session.user.organizationId || "",
      },
      include: {
        aircraftImages: { orderBy: { sortOrder: "asc" } },
        charterRequest: true,
      },
    }),
    prisma.fleetAircraft.findMany({
      where: { organizationId: session.user.organizationId || "", active: true },
      orderBy: [{ manufacturer: "asc" }, { model: "asc" }],
    }),
  ]);
  if (!quote) notFound();
  const query = await searchParams;
  const editable =
    ["DRAFT", "SUBMITTED", "UNDER_REVIEW"].includes(quote.status) &&
    quote.validUntil > new Date();
  return (
    <section className="provider-quote-page">
      <a className="back-link" href={`/dashboard/provider-requests/${id}`}>
        ← {quote.charterRequest.requestNumber}
      </a>
      <p className="eyebrow">AIRCRAFT OPTION</p>
      <h1>
        {quote.aircraftManufacturer} {quote.aircraftModel}
      </h1>
      {query.saved && <div className="notice success">Quote saved.</div>}
      {query.error && (
        <div className="notice error">
          Review all required fields and confirmations.
        </div>
      )}
      {editable ? (
        <QuoteForm
          distributionId={id}
          quote={quote}
          fleet={fleet}
          action={saveAuthenticatedQuote}
        />
      ) : (
        <div className="notice">
          This quote is locked because it is expired or has moved beyond
          provider editing.
        </div>
      )}
      <section className="admin-card image-manager">
        <p className="eyebrow">AIRCRAFT IMAGES</p>
        <h2>Gallery</h2>
        <div className="image-grid">
          {quote.aircraftImages.map((image) => (
            <article key={image.id}>
              <img
                src={image.imageUrl}
                alt={`${quote.aircraftManufacturer} ${quote.aircraftModel}`}
              />
              {editable && (
                <form action={deleteAircraftImage}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <button className="secondary danger">Remove</button>
                </form>
              )}
            </article>
          ))}
        </div>
        {editable && quote.aircraftImages.length < 10 && (
          <form action={uploadAircraftImage} className="upload-form">
            <input type="hidden" name="quoteId" value={quote.id} />
            <label>
              Image type
              <select name="imageType">
                <option value="EXTERIOR">Exterior</option>
                <option value="CABIN">Cabin</option>
                <option value="SEAT_MAP">Seat map</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label>
              JPEG, PNG, or WebP · maximum 8 MB
              <input
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                required
              />
            </label>
            <button>Upload image</button>
          </form>
        )}
        <p className="muted">
          Scan status is recorded per file. Configure production malware
          scanning before launch.
        </p>
      </section>
    </section>
  );
}
