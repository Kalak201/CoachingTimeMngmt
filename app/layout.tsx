import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Timesheets & Invoices · London Knights", template: "%s · LK Timesheets" },
  description: "Coach timesheets and monthly invoices for London Knights Basketball Club.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "LK Timesheets", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#7a1733",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
