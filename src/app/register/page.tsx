import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Create account — LinkScope" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main className="container page narrow">
      <h1>Create your account</h1>
      <p className="hint" style={{ marginBottom: 18 }}>
        One account, all your links.
      </p>
      <div className="card">
        <AuthForm mode="register" />
      </div>
      <p className="hint" style={{ marginTop: 16 }}>
        Already registered? <Link href="/login">Log in</Link>.
      </p>
    </main>
  );
}
