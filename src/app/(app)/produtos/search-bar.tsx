"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScanButton } from "@/components/app/barcode-scanner";

export function SearchBar({ q }: { q?: string }) {
  const router = useRouter();
  return (
    <form action="/produtos" className="flex gap-2">
      <div className="relative flex-1">
        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input name="q" defaultValue={q} placeholder="Buscar por nome, categoria ou código" className="pl-9" aria-label="Buscar produtos" />
      </div>
      <Button type="submit" variant="secondary">Buscar</Button>
      <ScanButton label="Escanear" onDetected={(code) => router.push(`/produtos?q=${encodeURIComponent(code)}&scan=1`)} />
    </form>
  );
}
