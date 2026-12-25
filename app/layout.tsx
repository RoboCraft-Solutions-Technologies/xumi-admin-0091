import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Xumi Admin · Pre-orders",
  description: "Live admin dashboard for incoming Xumi pre-orders",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
