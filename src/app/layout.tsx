import type { Metadata, Viewport } from "next";
import { Anton, Inter, Pacifico } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});
const pacifico = Pacifico({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pacifico",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "House of Thrift", template: "%s · House of Thrift" },
  description: "Friperie au Bénin. Des pièces uniques, un seul exemplaire chacune.",
};

export const viewport: Viewport = { themeColor: "#675340", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${anton.variable} ${pacifico.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
