import { googleSignInAction } from "./actions";
import { SubmitButton } from "@/components/app/submit-button";

export function GoogleButton() {
  return (
    <form action={googleSignInAction}>
      <SubmitButton variant="outline" className="w-full" pendingText="Abrindo o Google…">
        <svg viewBox="0 0 24 24" aria-hidden className="size-4">
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.6 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
        Entrar com Google
      </SubmitButton>
    </form>
  );
}
