"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * Igual ao useActionState, mas NÃO limpa o formulário depois do envio.
 * (Com <form action>, o React 19 reseta os campos — inclusive selects controlados —
 * mesmo quando a validação falha.) Para limpar após sucesso, troque a `key` do form.
 */
export function useFormAction<S>(action: (state: Awaited<S>, fd: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
