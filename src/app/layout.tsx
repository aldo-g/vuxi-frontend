/**
 * Root Layout Component
 * 
 * The top-level layout wrapper for the entire Next.js application.
 * Establishes the HTML document structure, global styling, and 
 * application-wide providers.
 * 
 * @responsibilities
 * - Sets up HTML document structure with Inter font
 * - Provides global CSS styling via globals.css
 * - Wraps application in error boundary for crash protection
 * - Initializes global providers (React Query, theme, etc.)
 * - Defines application metadata (title, description)
 */

import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { Providers, ErrorBoundary, Tracker } from "@/components/common";

const inter = Inter({ subsets: ["latin"] });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "Vuxi - AI-Powered Web Analysis",
  description: "Professional web analysis powered by AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB">
      <body className={`${inter.className} ${outfit.variable}`}>
        <Tracker />
        <ErrorBoundary>
          <Providers>{children}</Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}