import type { Metadata } from "next";
import AdminStudioShell from "@/components/admin-studio-shell";

// The admin area is private: never index it, never follow links out of it.
export const metadata: Metadata = {
  title: "Cook Out Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminStudioShell>{children}</AdminStudioShell>;
}
