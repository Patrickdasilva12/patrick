"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ScanBarcode, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Leitor de código de barras pela câmera (EAN-13, EAN-8, Code128, QR...).
 * A câmera só funciona em HTTPS ou em http://localhost.
 */
export function BarcodeScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } } },
          videoRef.current!,
          (result, _err, ctrl) => {
            if (result) {
              ctrl.stop();
              navigator.vibrate?.(80);
              onDetected(result.getText());
            }
          },
        );
        if (cancelled) controls.stop();
        else stop = () => controls.stop();
      } catch {
        setError("Não foi possível abrir a câmera. Verifique a permissão do navegador ou digite o código abaixo.");
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [onDetected]);

  // Portal: o diálogo fica fora de qualquer <form> da página (form dentro de form não funciona)
  return createPortal(
    <div role="dialog" aria-modal aria-label="Ler código de barras" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="bg-background w-full max-w-md space-y-4 rounded-xl p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold"><ScanBarcode className="size-5" /> Aponte para o código de barras</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar"><X /></Button>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="size-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80 shadow-[0_0_8px_red]" />
        </div>
        {error && <p className="text-destructive text-sm">{error}</p>}

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (manual.trim()) onDetected(manual.trim());
          }}
        >
          <Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Ou digite o código" inputMode="numeric" aria-label="Código digitado" />
          <Button type="submit" variant="outline">OK</Button>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/** Botão que abre o leitor e devolve o código lido. */
export function ScanButton({ onDetected, label = "Ler código", ...props }: { onDetected: (code: string) => void; label?: string } & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)} {...props}>
        <ScanBarcode /> <span className="sr-only sm:not-sr-only">{label}</span>
      </Button>
      {open && (
        <BarcodeScanner
          onClose={() => setOpen(false)}
          onDetected={(code) => {
            setOpen(false);
            onDetected(code);
          }}
        />
      )}
    </>
  );
}
