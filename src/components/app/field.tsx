import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = React.ComponentProps<typeof Input> & { label: string; name: string; errors?: string[] };

/** Campo de formulário com rótulo e mensagem de erro. */
export function Field({ label, name, errors, id, ...props }: Props) {
  const inputId = id ?? name;
  const errorId = `${inputId}-error`;
  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input id={inputId} name={name} aria-invalid={!!errors?.length} aria-describedby={errors?.length ? errorId : undefined} {...props} />
      {errors?.length ? (
        <p id={errorId} className="text-destructive text-sm">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
