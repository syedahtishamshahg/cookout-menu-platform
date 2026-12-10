import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import AdminStudioShell from "@/components/admin-studio-shell";

export const dynamic = "force-dynamic";

// The admin area is private: never index it, never follow links out of it.
export const metadata: Metadata = {
  title: "Cook Out Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin", {
    headers: { Cookie: cookieStore.toString() },
  });

  let admin: { id: string; email: string; role: string; status: string } | null = null;
  try {
    admin = await getAdminFromRequest(request);
  } catch {
    admin = null;
  }

  return (
    <AdminStudioShell isAuthenticated={Boolean(admin)} adminEmail={admin?.email ?? ""}>
      {children}
    </AdminStudioShell>
  );
}
