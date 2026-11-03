import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact & Corrections",
  description: "Report a correction or send a supporting source for Cook Out menu, nutrition, price or location information.",
  alternates: { canonical: "/contact/" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
