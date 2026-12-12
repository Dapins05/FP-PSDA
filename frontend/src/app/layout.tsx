import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AlgorithmToastProvider } from "@/context/AlgorithmToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { ListingsProvider } from "@/context/ListingsContext";
import { Navbar } from "@/components/Navbar";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { AlgorithmToast, PageBackdrop } from "@/components/ui";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "ParisStay — Explore & Save Paris Stays",
  description:
    "Discover, filter, and save curated accommodations across Paris neighborhoods with an interactive map and travel times.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="relative min-h-screen bg-canvas font-sans text-ink antialiased">
        <PageBackdrop />
        <AlgorithmToastProvider>
          <AuthProvider>
            <ListingsProvider>
              <div className="relative z-10">
                <Navbar />
                <main>{children}</main>
              </div>
              <ListingDetailModal />
              <AlgorithmToast />
            </ListingsProvider>
          </AuthProvider>
        </AlgorithmToastProvider>
      </body>
    </html>
  );
}
