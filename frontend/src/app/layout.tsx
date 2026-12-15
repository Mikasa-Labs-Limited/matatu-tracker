import type { Metadata } from "next";
import { Archivo, Public_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Navbar from "@/components/Navbar";

const display = Archivo({ subsets: ["latin"], variable: "--font-display", weight: ["700", "800"] });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Matatu Tracker | Mikasa Labs",
  description: "Mikasa Labs' live matatu locations, fares and traffic alerts for Nairobi commuters.",
  icons: { icon: "/mikasa-labs-logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <AuthProvider>
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
