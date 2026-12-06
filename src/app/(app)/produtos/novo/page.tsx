import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentOrg } from "@/lib/tenant";
import { productFormOptions } from "@/services/product.service";
import { createProductAction } from "../actions";
import { ProductForm } from "../product-form";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ barcode?: string }> }) {
  const { orgId } = await getCurrentOrg();
  const { barcode } = await searchParams;
  const options = await productFormOptions(orgId);

  return (
    <div className="space-y-6">
      <Link href="/produtos" className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"><ArrowLeft className="size-4" /> Produtos</Link>
      <h1 className="text-2xl font-bold tracking-tight">Novo produto</h1>
      <ProductForm action={createProductAction} options={options} defaults={{ barcode }} submitLabel="Cadastrar produto" />
    </div>
  );
}
