import type { Metadata } from "next";
import { Fira_Code, Gudea, Voltaire } from "next/font/google";
import "./globals.css";

const voltaire = Voltaire({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-voltaire",
});

const gudea = Gudea({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-gudea",
});

const firaCode = Fira_Code({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fira-code",
});

export const metadata: Metadata = {
  title: "OPERATION: BLACKOUT — Cyber Escape Challenge",
  description:
    "A classified cyber-investigation operation. Trace the breach, decode the transmission, stop the NEXA-OS countdown.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${voltaire.variable} ${gudea.variable} ${firaCode.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
