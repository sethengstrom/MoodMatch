import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MoodMatch — Cannabinoid Profiles & Dispensary Finder",
  description:
    "Find cannabinoid ratios for your desired mood and discover dispensaries near you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
