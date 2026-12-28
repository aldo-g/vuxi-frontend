/**
 * Header Component - logo, a link back, and the actions of the page
 */

import Link from "next/link";
import { Logo } from "@/components/common/logo";
import { UserNav } from "./user-nav";

interface HeaderProps {
  link?: { href: string; label: string };
  /** Actions on the right; the account menu when left out */
  children?: React.ReactNode;
}

export function Header({ link, children }: HeaderProps) {
  return (
    <header className="border-b">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/" aria-label="Vuxi home"><Logo className="h-8 sm:h-9" /></Link>
          {link && <Link href={link.href} className="text-link print-hide text-slate-600">{link.label}</Link>}
        </div>
        <div className="print-hide flex flex-wrap items-center gap-3">{children ?? <UserNav />}</div>
      </div>
    </header>
  );
}
