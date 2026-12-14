import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Log in — LinkScope" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  const { next } = await searchParams;
  // Only same-site paths are accepted as a redirect target, never a full URL.
  const nextPath = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  return (
    <main className="container page narrow">
      <h1>Welcome back</h1>
      <p className="hint" style={{ marginBottom: 18 }}>
        Log in to manage your links.
      </p>
      <div className="card">
        <AuthForm mode="login" nextPath={nextPath} />
      </div>
      <p className="hint" style={{ marginTop: 16 }}>
        No account yet? <Link href="/register">Create one</Link>.
      </p>
    </main>
  );
}
