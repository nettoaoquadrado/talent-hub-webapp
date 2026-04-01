"use client";

import * as React from "react";
import { ChevronDown, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

export interface FilterSectionProps {
  /** Id do formulário (para associar o botão Buscar e permitir submit com Enter) */
  formId: string;
  /** Se a seção está expandida */
  open: boolean;
  /** Callback quando o estado expandido/colapsado muda */
  onOpenChange: (open: boolean) => void;
  /** Callback ao aplicar filtros (Buscar ou Enter) */
  onApply: () => void;
  /** Callback ao limpar filtros */
  onClear: () => void;
  /** Conteúdo do formulário (campos de filtro) */
  children: React.ReactNode;
  /** Classes adicionais no Card */
  className?: string;
  /** Layout da grid dos filtros (default: grid-cols-2 lg:grid-cols-3) */
  gridClassName?: string;
}

/**
 * Seção de filtros padronizada para telas de listagem.
 * Inclui título colapsável, botão Limpar filtros, botão Buscar e formulário
 * que submete com Enter para acessibilidade.
 */
export function FilterSection({
  formId,
  open,
  onOpenChange,
  onApply,
  onClear,
  children,
  className,
  gridClassName = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
}: FilterSectionProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply();
  };

  return (
    <Card className={cn(className)}>
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 text-left outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background rounded-md -ml-1 pl-1"
              aria-expanded={open}
              aria-controls={`${formId}-content`}
            >
              <ChevronDown
                className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")}
                aria-hidden
              />
              <CardTitle className="text-lg">Filtros</CardTitle>
            </button>
          </CollapsibleTrigger>
          <CardAction className="col-start-2 row-span-2 row-start-1 self-center flex flex-wrap gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClear}
              className="gap-2 min-h-[44px] sm:min-h-9"
              aria-label="Limpar filtros"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Limpar filtros
            </Button>
            <Button type="submit" form={formId} className="gap-2 min-h-[44px] sm:min-h-9" aria-label="Aplicar filtros">
              <Search className="h-4 w-4" aria-hidden />
              Buscar
            </Button>
          </CardAction>
        </CardHeader>
        <CollapsibleContent id={`${formId}-content`}>
          <CardContent className="space-y-4 pt-6">
            <form
              id={formId}
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
            >
              <div className={gridClassName}>{children}</div>
            </form>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
