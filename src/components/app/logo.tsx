import Link from "next/link";
import { PackageCheck } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-bold tracking-tight">
      <span className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg">
        <PackageCheck className="size-5" />
      </span>
      EstoqueVivo
    </Link>
  );
}
