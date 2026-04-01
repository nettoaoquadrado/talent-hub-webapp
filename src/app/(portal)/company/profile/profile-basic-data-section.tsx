"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import type { CompanyRecord, UpdateCompanyPayload } from "@/services/company-service";
import { onlyDigits } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const COMPANY_SIZES = [
  { value: "startup", label: "Startup" },
  { value: "small", label: "Pequena (1-50 funcionários)" },
  { value: "medium", label: "Média (51-500 funcionários)" },
  { value: "large", label: "Grande (501+ funcionários)" },
  { value: "government", label: "Setor público" },
] as const;

const basicDataSchema = z.object({
  corporateName: z.string().min(2, "Informe a razão social."),
  tradeName: z.string().min(2, "Informe o nome fantasia."),
  cnpj: z
    .string()
    .min(14, "CNPJ deve ter 14 dígitos.")
    .refine((v) => /^\d{14}$/.test(v.replace(/\D/g, "")), "CNPJ inválido."),
  description: z.string().optional(),
  sector: z.string().optional(),
  size: z.enum(["startup", "small", "medium", "large", "government"], {
    message: "Selecione o porte.",
  }),
  foundedYear: z
    .string()
    .optional()
    .refine(
      (v) =>
        !v ||
        v === "" ||
        (Number.isInteger(Number(v)) &&
          Number(v) >= 1000 &&
          Number(v) <= new Date().getFullYear()),
      "Ano inválido."
    ),
});

type BasicDataFormValues = z.infer<typeof basicDataSchema>;

const inputClassName = cn(
  "border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none md:text-sm",
  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
  "disabled:opacity-50"
);

export function ProfileBasicDataSection({
  company,
  onSave,
  isSaving,
  saveError,
}: {
  company: CompanyRecord;
  onSave: (payload: UpdateCompanyPayload) => void;
  isSaving: boolean;
  saveError: string | null;
}) {
  const form = useForm<BasicDataFormValues>({
    resolver: zodResolver(basicDataSchema),
    defaultValues: {
      corporateName: "",
      tradeName: "",
      cnpj: "",
      description: "",
      sector: "",
      size: "small",
      foundedYear: undefined,
    },
  });

  useEffect(() => {
    if (!company) return;
    form.reset({
      corporateName: company.corporateName ?? "",
      tradeName: company.tradeName ?? "",
      cnpj: company.cnpj ? onlyDigits(company.cnpj) : "",
      description: company.description ?? "",
      sector: company.sector ?? "",
      size: (company.size as BasicDataFormValues["size"]) ?? "small",
      foundedYear: company.foundedYear != null ? String(company.foundedYear) : "",
    });
  }, [company, form]);

  function onSubmit(data: BasicDataFormValues) {
    const year = data.foundedYear?.trim();
    const foundedYear =
      year && !Number.isNaN(Number(year))
        ? Number(year)
        : null;
    const payload: UpdateCompanyPayload = {
      corporateName: data.corporateName.trim(),
      tradeName: data.tradeName.trim(),
      cnpj: onlyDigits(data.cnpj),
      description: data.description?.trim() || null,
      sector: data.sector?.trim() || null,
      size: data.size,
      foundedYear,
    };
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dados gerais</CardTitle>
        <p className="text-sm text-muted-foreground">
          Razão social, nome fantasia e informações básicas da empresa.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="corporateName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Razão social</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tradeName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome fantasia</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cnpj"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CNPJ</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="14 dígitos"
                      maxLength={18}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição (opcional)</FormLabel>
                  <FormControl>
                    <textarea
                      className={cn(inputClassName, "min-h-[80px] py-2")}
                      {...field}
                      value={field.value ?? ""}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="sector"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Setor (opcional)</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ""} disabled={isSaving} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Porte</FormLabel>
                    <FormControl>
                      <select
                        className={inputClassName}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value as BasicDataFormValues["size"])}
                        disabled={isSaving}
                      >
                        {COMPANY_SIZES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="foundedYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ano de fundação (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Ex.: 2020"
                      min={1000}
                      max={new Date().getFullYear()}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value)}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar dados gerais"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
