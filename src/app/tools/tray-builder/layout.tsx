import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tray Builder",
  description: "Build a Cook Out tray combination from published menu items and compare the available nutrition.",
  alternates: { canonical: "/tools/tray-builder/" },
};

export default function TrayBuilderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
