import "./globals.css";
import type { Metadata } from "next";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "De Crab Hotel & Suites - Luxury Hospitality in Rivers State",
  description: "Experience world-class luxury and comfort at De Crab Hotel & Suites, a refined destination for exceptional hospitality in Rivers State.",
  icons: {
    icon: "/image.png",
    apple: "/image.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-charcoal-950 text-cream-100 antialiased">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
