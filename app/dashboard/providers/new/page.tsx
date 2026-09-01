import { requireRole } from "@/server/auth/authorization";
import { ProviderFields } from "@/components/admin/provider-fields";
import { ActionForm } from "@/components/admin/action-form";
import { createProvider } from "../actions";
export default async function NewProviderPage(){await requireRole("ADMIN");return <><div className="admin-heading"><div><a className="back-link" href="/dashboard/providers">← Providers</a><p className="eyebrow">NEW PROVIDER</p><h1>Add an organization</h1></div></div><section className="admin-card provider-editor"><ActionForm action={createProvider}><ProviderFields/><button>Create provider</button></ActionForm></section></>}
