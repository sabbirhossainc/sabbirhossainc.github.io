import { FlagSelect } from "@/components/admin/flag-select";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export const metadata = { title: "Pages and flags" };

export default async function Flags() {
  const api = sdk.admin((await requireOwner()).owner);
  const flags = await api.flags.list();
  return (
    <Page width="wide">
      <PageHeader
        title="Pages and flags"
        description="Hidden pages answer 404 and leave nav and sitemap; coming soon shows a noindex page linked from the footer."
      />
      <div className="overflow-x-auto">
        <table className="w-full max-w-3xl text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-2">
                Flag
              </th>
              <th scope="col">State</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {flags.map((f) => (
              <tr key={f.key} className="border-b">
                <td className="py-2 pr-3">
                  <code>{f.key}</code>
                </td>
                <td>
                  <FlagSelect flagKey={f.key} state={f.state} note={f.note} />
                </td>
                <td className="text-muted-foreground">{f.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
