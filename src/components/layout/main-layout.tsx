/**
 * Main Layout Component - header and content area of the signed-in pages
 */

import { Header } from "./header";

interface MainLayoutProps {
  children: React.ReactNode;
  link?: { href: string; label: string };
}

export function MainLayout({ children, link }: MainLayoutProps) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header link={link} />
      <main className="wrap flex-1 pt-14 pb-24">{children}</main>
    </div>
  );
}
