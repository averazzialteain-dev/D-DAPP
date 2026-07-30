import type { Metadata } from "next";
import { Cinzel, Alegreya_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-cinzel",
  display: "swap",
});

const alegreya = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-alegreya",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Emberfall — Registro di Campagna D&D",
  description:
    "Il compagno di campagna a lume di candela: eroi, imprese, formule, bottino e dadi — tutto in un unico registro.",
  icons: {
    icon: [
      { url: "/images/logo-64.png", sizes: "64x64", type: "image/png" },
      { url: "/images/logo.png", sizes: "256x256", type: "image/png" },
    ],
    shortcut: "/images/logo-64.png",
    apple: [{ url: "/images/logo-180.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Emberfall — Registro di Campagna D&D",
    description:
      "Eroi, imprese, formule, bottino e avventure narrate dal Dungeon Master AI.",
    images: ["/images/logo.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${cinzel.variable} ${alegreya.variable}`}>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
