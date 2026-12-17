"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconPlus } from "@/components/icons";

// One row, not a form on a page: the destination is the only required field and
// the button sits where the eye already is.
export function NewLinkForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const response = await fetch("/api/links", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          destinationUrl: String(data.get("destinationUrl") ?? ""),
          title: String(data.get("title") ?? "") || null,
          slug: String(data.get("slug") ?? "") || null,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setError(body?.error?.message ?? "Could not create the link.");
        setPending(false);
        return;
      }

      form.reset();
      setPending(false);
      router.refresh();
    } catch {
      setError("Cannot reach the server. Try again.");
      setPending(false);
    }
  }

  return (
    <form className="card new-link" onSubmit={onSubmit} noValidate>
      <div className="new-link-row">
        <input
          className="input"
          id="destinationUrl"
          name="destinationUrl"
          type="url"
          placeholder="Paste a long URL to shorten"
          aria-label="Destination URL"
          required
          style={{ flex: "3 1 260px" }}
        />
        <input
          className="input"
          id="title"
          name="title"
          type="text"
          placeholder="Title (optional)"
          aria-label="Title"
          maxLength={300}
          style={{ flex: "2 1 180px" }}
        />
        <input
          className="input"
          id="slug"
          name="slug"
          type="text"
          placeholder="Custom code (optional)"
          aria-label="Short code"
          maxLength={32}
          style={{ flex: "1 1 150px" }}
        />
        <button className="btn btn-primary" type="submit" disabled={pending}>
          <IconPlus />
          {pending ? "Creating..." : "Shorten"}
        </button>
      </div>
      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}
    </form>
  );
}
