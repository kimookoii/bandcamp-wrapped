import type { Metadata } from "next";
import { Bowlby_One, Lora, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const sans = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const serif = Lora({ subsets: ["latin"], style: "italic", variable: "--font-serif" });
const chunky = Bowlby_One({ subsets: ["latin"], weight: "400", variable: "--font-chunky" });

export const metadata: Metadata = {
  title: "Bandcamp Wrapped Unofficial",
  description: "A year in independent music, built from your public Bandcamp collection.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${chunky.variable}`}>
      <body>{children}</body>
    </html>
  );
}
