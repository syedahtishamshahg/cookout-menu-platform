import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shake Mixer",
  description: "Combine two Cook Out milkshake flavors and see the resulting mix.",
  alternates: { canonical: "/tools/shake-mixer/" },
};

export default function ShakeMixerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
