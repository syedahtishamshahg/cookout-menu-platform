import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search",
  description: "Search published Cook Out menu items, categories and nutrition records.",
  alternates: { canonical: "/search/" },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
