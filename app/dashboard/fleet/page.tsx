import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { FleetFields } from "@/components/provider/fleet-fields";
import {
  configureFleetApi,
  deleteFleetAircraft,
  importFleet,
  saveFleetAircraft,
} from "./actions";

export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    configured?: string;
    imported?: string;
    error?: string;
  }>;
}) {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId)
    throw new Error("Provider organization required");
  const [aircraft, integration, query] = await Promise.all([
    prisma.fleetAircraft.findMany({
      where: { organizationId: session.user.organizationId },
      orderBy: [{ active: "desc" }, { manufacturer: "asc" }, { model: "asc" }],
    }),
    prisma.providerIntegration.findUnique({
      where: { organizationId: session.user.organizationId },
    }),
    searchParams,
  ]);
  const importReady = Boolean(
    integration?.apiBaseUrl && integration.fleetEndpoint,
  );
  return (
    <>
      <div className="admin-heading">
        <div>
          <p className="eyebrow">FLEET INVENTORY</p>
          <h1>Your aircraft</h1>
          <p>
            Save aircraft once, then reuse their details when preparing quotes.
          </p>
        </div>
        {importReady && (
          <form action={importFleet}>
            <button className="secondary">Import from operator API</button>
          </form>
        )}
      </div>
      {query.saved && <div className="notice success">Aircraft saved.</div>}
      {query.configured && (
        <div className="notice success">Fleet API configuration saved.</div>
      )}
      {query.imported && (
        <div className="notice success">
          Imported {query.imported} aircraft from the operator API.
        </div>
      )}
      {query.error === "validation" && (
        <div className="notice error">
          Review the aircraft details and try again.
        </div>
      )}
      {query.error === "configuration" && (
        <div className="notice error">
          Review the API URL, authentication, and JSON mapping.
        </div>
      )}
      {query.error === "import" && (
        <div className="notice error">
          The fleet import failed. Check the endpoint, credentials, and response
          mapping.
        </div>
      )}
      <details className="admin-card fleet-api-config" open={!importReady}>
        <summary>Operator API import settings</summary>
        <p className="muted">
          Connect a JSON fleet endpoint. Credentials are encrypted and never
          displayed after saving.
        </p>
        <form action={configureFleetApi} className="fleet-form">
          <div className="form-grid">
            <label>
              API base URL
              <input
                name="apiBaseUrl"
                type="url"
                defaultValue={integration?.apiBaseUrl || ""}
                placeholder="https://api.operator.com"
                required
              />
            </label>
            <label>
              Fleet endpoint
              <input
                name="fleetEndpoint"
                defaultValue={integration?.fleetEndpoint || ""}
                placeholder="/v1/aircraft"
                required
              />
            </label>
            <label>
              Authentication
              <select
                name="authenticationType"
                defaultValue={integration?.authenticationType || "NONE"}
              >
                <option value="NONE">None</option>
                <option value="BEARER_TOKEN">Bearer token</option>
                <option value="API_KEY_HEADER">API key header</option>
                <option value="BASIC_AUTH">Basic authentication</option>
              </select>
            </label>
            <label>
              API key header
              <input
                name="apiKeyHeaderName"
                defaultValue={integration?.apiKeyHeaderName || ""}
                placeholder="X-API-Key"
              />
            </label>
            <label>
              Username
              <input
                name="basicAuthUsername"
                defaultValue={integration?.basicAuthUsername || ""}
              />
            </label>
            <label>
              API key / bearer token
              <input
                name="apiKey"
                type="password"
                autoComplete="new-password"
                placeholder={
                  integration?.encryptedApiKey
                    ? "Saved — leave blank to keep"
                    : "Enter credential"
                }
              />
            </label>
            <label>
              Basic-auth password
              <input
                name="basicAuthPassword"
                type="password"
                autoComplete="new-password"
                placeholder={
                  integration?.encryptedBasicAuthPassword
                    ? "Saved — leave blank to keep"
                    : "Enter password"
                }
              />
            </label>
          </div>
          <label>
            Response mapping (JSON)
            <textarea
              name="fleetResponseMapping"
              defaultValue={
                integration?.fleetResponseMapping
                  ? JSON.stringify(integration.fleetResponseMapping, null, 2)
                  : ""
              }
              placeholder={
                '{"items":"$.data","externalId":"$.id","manufacturer":"$.make","model":"$.model","aircraftCategory":"$.category","passengerCapacity":"$.seats"}'
              }
            />
          </label>
          <p className="muted">
            Without a mapping, Onyx recognizes common fields such as{" "}
            <code>aircraft</code>, <code>data</code>, <code>id</code>,{" "}
            <code>make</code>, <code>model</code>, <code>category</code>, and{" "}
            <code>seats</code>.
          </p>
          <button>Save API settings</button>
        </form>
      </details>
      <div className="fleet-grid">
        {aircraft.map((item) => (
          <details className="admin-card fleet-card" key={item.id}>
            <summary>
              <div>
                <span className="eyebrow">
                  {item.aircraftCategory.replaceAll("_", " ")}
                </span>
                <h2>
                  {item.manufacturer} {item.model}
                </h2>
                <p>
                  {[
                    item.tailNumber,
                    item.year,
                    `${item.passengerCapacity} passengers`,
                    item.homeAirportCode,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span
                className={`status ${item.active ? "status-approved" : "status-expired"}`}
              >
                {item.active ? "ACTIVE" : "INACTIVE"}
              </span>
            </summary>
            <form action={saveFleetAircraft} className="fleet-form">
              <input type="hidden" name="aircraftId" value={item.id} />
              <FleetFields aircraft={item} />
              <button>Save aircraft</button>
            </form>
            <form action={deleteFleetAircraft}>
              <input type="hidden" name="aircraftId" value={item.id} />
              <button className="secondary danger">Remove aircraft</button>
            </form>
            <small className="muted">
              {item.source === "API"
                ? `API synced ${item.lastSyncedAt?.toLocaleString("en-CA", { timeZone: "America/Toronto" })}`
                : "Added manually"}
            </small>
          </details>
        ))}
      </div>
      <details className="new-coverage fleet-add" open={aircraft.length === 0}>
        <summary>Add an aircraft manually</summary>
        <form action={saveFleetAircraft} className="fleet-form">
          <FleetFields />
          <button>Add to fleet</button>
        </form>
      </details>
    </>
  );
}
