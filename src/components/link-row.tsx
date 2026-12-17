"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconCheck,
  IconCopy,
  IconEdit,
  IconExternal,
  IconPower,
  IconTrash,
} from "@/components/icons";

export type LinkRowData = {
  id: string;
  slug: string;
  title: string | null;
  destinationUrl: string;
  domain: string | null;
  clickCount: number;
  isActive: boolean;
  spark: number[];
};

function Sparkline({ values }: { values: number[] }) {
  const width = 84;
  const height = 24;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - 2 - (value / max) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LinkRow({ link }: { link: LinkRowData }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/r/${link.slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError("Copy failed. Select the code and copy it by hand.");
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const data = new FormData(event.currentTarget);

    const response = await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: String(data.get("title") ?? ""),
        destinationUrl: String(data.get("destinationUrl") ?? ""),
        slug: String(data.get("slug") ?? ""),
      }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;
      setError(body?.error?.message ?? "Could not save the changes.");
      setPending(false);
      return;
    }

    setPending(false);
    setEditing(false);
    router.refresh();
  }

  async function toggleActive() {
    setPending(true);
    await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !link.isActive }),
    });
    setPending(false);
    router.refresh();
  }

  async function remove() {
    const sure = window.confirm("Delete this link? The short code stops working immediately.");
    if (!sure) return;
    setPending(true);
    await fetch(`/api/links/${link.id}`, { method: "DELETE" });
    setPending(false);
    router.refresh();
  }

  return (
    <>
      <tr data-testid="link-row" data-slug={link.slug}>
        <td>
          <span className="chip">
            /r/{link.slug}
            <button
              type="button"
              className="icon-btn"
              style={{ width: 22, height: 22 }}
              aria-label={copied ? "Copied" : "Copy short link"}
              title={copied ? "Copied" : "Copy short link"}
              onClick={copy}
            >
              {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
            </button>
          </span>
        </td>
        <td>
          <div className="cell-dest">
            <span className="title" title={link.title ?? link.destinationUrl}>
              {link.title ?? link.domain ?? "Untitled link"}
            </span>
            <a
              className="url"
              href={link.destinationUrl}
              target="_blank"
              rel="noreferrer noopener"
              title={link.destinationUrl}
            >
              {link.destinationUrl.replace(/^https?:\/\//, "")}
            </a>
          </div>
        </td>
        <td className="col-spark" style={{ color: "var(--brand)" }}>
          <Sparkline values={link.spark} />
        </td>
        <td className="num" data-testid="click-count">
          {link.clickCount}
        </td>
        <td>
          <span className={link.isActive ? "badge badge-ok" : "badge badge-warn"}>
            {link.isActive ? "Active" : "Disabled"}
          </span>
        </td>
        <td>
          <div className="cell-actions">
            <a
              className="icon-btn"
              href={`/r/${link.slug}`}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Open short link"
              title="Open short link"
            >
              <IconExternal size={15} />
            </a>
            <button
              type="button"
              className="icon-btn"
              aria-label="Edit"
              title="Edit"
              onClick={() => setEditing((open) => !open)}
            >
              <IconEdit size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={link.isActive ? "Disable" : "Enable"}
              title={link.isActive ? "Disable" : "Enable"}
              onClick={toggleActive}
              disabled={pending}
            >
              <IconPower size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              data-danger="true"
              aria-label="Delete"
              title="Delete"
              onClick={remove}
              disabled={pending}
            >
              <IconTrash size={15} />
            </button>
          </div>
        </td>
      </tr>

      {editing ? (
        <tr className="edit-row">
          <td colSpan={6}>
            <form className="stack" onSubmit={save} style={{ gap: 8 }}>
              {error ? (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              ) : null}
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                <input
                  className="input"
                  name="title"
                  defaultValue={link.title ?? ""}
                  placeholder="Title"
                  maxLength={300}
                  style={{ flex: "2 1 200px" }}
                />
                <input
                  className="input"
                  name="destinationUrl"
                  defaultValue={link.destinationUrl}
                  aria-label="Destination URL"
                  required
                  style={{ flex: "3 1 260px" }}
                />
                <input
                  className="input"
                  name="slug"
                  defaultValue={link.slug}
                  aria-label="Short code"
                  required
                  maxLength={32}
                  style={{ flex: "1 1 140px" }}
                />
                <button className="btn btn-primary btn-sm" type="submit" disabled={pending}>
                  {pending ? "Saving..." : "Save"}
                </button>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}
