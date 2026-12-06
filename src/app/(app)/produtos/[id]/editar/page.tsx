import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentOrg } from "@/lib/tenant";
import { getProduct, NotFoundError, productFormOptions } from "@/services/product.service";
import { updateProductAction } from "../../actions";
import { ProductForm } from "../../product-form";

export const metadata = { title: "Editar produto" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { orgId } = await getCurrentOrg();
  const { id } = await params;
  const product = await getProduct(orgId, id).catch((e) => (e instanceof NotFoundError ? null : Promise.reject(e)));
  if (!product) notFound();
  const options = await productFormOptions(orgId);

  return (
    <div className="space-y-6">
      <Link href={`/produtos/${id}`} className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"><ArrowLeft className="size-4" /> {product.name}</Link>
      <h1 className="text-2xl font-bold tracking-tight">Editar produto</h1>
      <ProductForm action={updateProductAction.bind(null, id)} options={options} defaults={product} submitLabel="Salvar alterações" />
    </div>
  );
}
