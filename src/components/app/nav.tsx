"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, LayoutDashboard, Package, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";

// `ready: false` = tela de uma etapa futura (aparece desabilitada)
export const NAV_ITEMS = [
  { href: "/dashboard", label: "Painel", icon: LayoutDashboard, ready: true },
  { href: "/produtos", label: "Produtos", icon: Package, ready: false },
  { href: "/entrada", label: "Entrada", icon: ArrowDownToLine, ready: false },
  { href: "/saida", label: "Saída", icon: ArrowUpFromLine, ready: false },
  { href: "/validades", label: "Validades", icon: CalendarClock, ready: false },
  { href: "/compras", label: "Compras", icon: ShoppingCart, ready: false },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:px-0">
      {NAV_ITEMS.map(({ href, label, icon: Icon, ready }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const cls = cn(
          "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          !ready && "pointer-events-none opacity-50",
        );
        return ready ? (
          <Link key={href} href={href} className={cls} aria-current={active ? "page" : undefined}>
            <Icon className="size-4" /> {label}
          </Link>
        ) : (
          <span key={href} className={cls} title="Em breve" aria-disabled>
            <Icon className="size-4" /> {label}
          </span>
        );
      })}
    </nav>
  );
}
