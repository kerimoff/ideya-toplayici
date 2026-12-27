import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

// latin-ext carries ə, ğ, ş, ı and İ; without it they would fall back to a system font.
const serif = Source_Serif_4({
  subsets: ["latin", "latin-ext"],
  variable: "--font-source-serif",
});

const sans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plex-sans",
});

const title = "Öyrətməyi asanlaşdıracaq tətbiq hansı olardı?";
const description =
  "Müəllim, valideyn və təhsil işçilərinin ideyalarını toplayırıq. Ən faydalılarını seçib pulsuz tətbiqə çeviririk.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, locale: "az_AZ", type: "website" },
};

export const viewport: Viewport = { themeColor: "#FAF7F2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
