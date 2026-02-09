"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[App Error]", error?.message ?? error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-xl font-semibold text-foreground">
        Algo deu errado
      </h2>
      <p className="max-w-md text-sm text-muted-foreground">
        Ocorreu um erro inesperado. Tente recarregar a página ou voltar ao início.
      </p>
      <Button onClick={reset} variant="default">
        Tentar novamente
      </Button>
    </div>
  );
}
