import type { Metadata } from "next";
import "./globals.css";
import GlobalRail from "@/components/GlobalRail";
import PrototypeBar from "@/components/PrototypeBar";

export const metadata: Metadata = {
  title: { default: "KBU Canvas", template: "%s · KBU Canvas" },
  description: "Coursework for graduate students at Khangchendzonga Buddhist University.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen font-sans antialiased md:flex">
        {/* The rail's column runs the full height of the page; the rail itself stays in view. */}
        <div className="sticky top-0 z-20 md:static md:w-[84px] md:shrink-0 md:bg-aub-950">
          <GlobalRail />
        </div>
        <div className="min-w-0 flex-1">
          <PrototypeBar />
          <main>{children}</main>
          <footer className="border-t border-heather-100 px-6 py-5 text-xs text-heather-600 lg:px-8">
            © 2026 Khangchendzonga Buddhist University · Taktse Estate, Pangthang, East Sikkim · KBU Canvas prototype
          </footer>
        </div>
      </body>
    </html>
  );
}
