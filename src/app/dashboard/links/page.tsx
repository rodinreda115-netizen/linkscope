import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { listLinks } from "@/lib/links";
import { linkSparklines } from "@/lib/stats";
import { NewLinkForm } from "@/components/new-link-form";
import { LinkRow } from "@/components/link-row";
import { IconInbox, IconSearch } from "@/components/icons";

export const metadata = { title: "Links — LinkScope" };
export const dynamic = "force-dynamic";

type Status = "all" | "active" | "disabled";

const FILTERS: Array<{ key: Status; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "disabled", label: "Disabled" },
];

export default async function LinksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/links");

  const params = await searchParams;
  const q = params.q ?? "";
  const status: Status = params.status === "active" || params.status === "disabled" ? params.status : "all";

  const data = await listLinks({
    ownerId: user.id,
    q,
    page: Number(params.page ?? "1"),
    status,
  });

  const spark = await linkSparklines(data.links.map((link) => link.id));
  const filtered = Boolean(q) || status !== "all";

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h1>Links</h1>
          <p>
            {data.totalLinks} link{data.totalLinks === 1 ? "" : "s"} · {data.totalClicks} recorded click
            {data.totalClicks === 1 ? "" : "s"}
          </p>
        </div>

        <form method="get" action="/dashboard/links" className="row" style={{ gap: 8 }}>
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <input
            className="input"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search title, URL, domain or code"
            aria-label="Search links"
            style={{ width: 280 }}
          />
          <button className="btn btn-ghost" type="submit">
            <IconSearch />
            Search
          </button>
        </form>
      </div>

      <NewLinkForm />

      <section className="panel" style={{ marginTop: "var(--sp-4)" }}>
        <div className="panel-head">
          <div className="filter-pills">
            {FILTERS.map((filter) => {
              const href = `/dashboard/links?status=${filter.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
              return (
                <Link
                  key={filter.key}
                  href={href}
                  className="filter-pill"
                  aria-current={status === filter.key ? "page" : undefined}
                >
                  {filter.label}
                </Link>
              );
            })}
          </div>
          <span className="hint">
            {data.links.length} shown{filtered ? " (filtered)" : ""}
          </span>
        </div>

        {data.links.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <IconInbox />
            </span>
            <h3>{filtered ? "No links match" : "No links yet"}</h3>
            <p>
              {filtered
                ? "Nothing here matches that search or filter. Clear it and try again."
                : "Paste a long URL in the bar above. The short code is created for you, and every visit is counted from the first click."}
            </p>
            {filtered ? (
              <Link className="btn btn-ghost btn-sm" href="/dashboard/links">
                Clear filters
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 160 }}>Short link</th>
                  <th>Destination</th>
                  <th className="col-spark" style={{ width: 110 }}>
                    Last 7 days
                  </th>
                  <th style={{ width: 90 }}>Clicks</th>
                  <th style={{ width: 110 }}>Status</th>
                  <th style={{ width: 150 }} aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {data.links.map((link) => (
                  <LinkRow
                    key={link.id}
                    link={{
                      id: link.id,
                      slug: link.slug,
                      title: link.title,
                      destinationUrl: link.destinationUrl,
                      domain: link.domain,
                      clickCount: link.clickCount,
                      isActive: link.isActive,
                      spark: spark[link.id] ?? [0, 0, 0, 0, 0, 0, 0],
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.pageCount > 1 ? (
        <div className="spread" style={{ marginTop: "var(--sp-4)" }}>
          <span className="hint">
            Page {data.page} of {data.pageCount}
          </span>
          <div className="row" style={{ gap: 8 }}>
            {data.page > 1 ? (
              <Link className="btn btn-ghost btn-sm" href={`/dashboard/links?page=${data.page - 1}`}>
                Previous
              </Link>
            ) : null}
            {data.page < data.pageCount ? (
              <Link className="btn btn-ghost btn-sm" href={`/dashboard/links?page=${data.page + 1}`}>
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
