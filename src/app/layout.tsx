import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SkillGap Reverse-Mapper — Editorial Career Studio",
  description:
    "Stop polishing resumes. Reverse-map target job descriptions into verified 7-day proof-of-work projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body className="min-h-screen bg-[#FAF9F6] text-[#111827] antialiased selection:bg-[#111827] selection:text-[#FAF9F6]">
        {children}
      </body>
    </html>
  );
}
