"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import type { CompanyRecord, UpdateCompanyPayload } from "@/services/company-service";
import { onlyDigits } from "@/lib/formatters";
import { formatZipcode, parseZipcode, fetchAddressByCep } from "@/lib/viacep";
import { UF_OPTIONS } from "@/lib/student-form-options";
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

const addressSchema = z.object({
  locationZipcode: z
    .string()
    .min(8, "CEP deve ter 8 dígitos.")
    .refine((v) => /^\d{8}$/.test(v.replace(/\D/g, "")), "CEP inválido."),
  locationCity: z.string().min(2, "Informe a cidade."),
  locationState: z.string().length(2, "UF deve ter 2 caracteres."),
  locationNeighborhood: z.string().min(2, "Informe o bairro."),
  locationNumber: z.string().min(1, "Informe o número."),
  locationComplement: z.string().optional(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export function ProfileAddressSection({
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
  const [cepLoading, setCepLoading] = useState(false);

  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      locationZipcode: "",
      locationCity: "",
      locationState: "",
      locationNeighborhood: "",
      locationNumber: "",
      locationComplement: "",
    },
  });

  useEffect(() => {
    if (!company) return;
    const state = (company.locationState ?? "").trim().toUpperCase();
    form.reset({
      locationZipcode: company.locationZipcode ?? "",
      locationCity: company.locationCity ?? "",
      locationState: state,
      locationNeighborhood: company.locationNeighborhood ?? "",
      locationNumber: company.locationNumber ? String(company.locationNumber) : "",
      locationComplement: company.locationComplement ?? "",
    });
  }, [company, form]);

  async function handleBuscarCep() {
    const cep = form.getValues("locationZipcode").replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepLoading(true);
    try {
      const addr = await fetchAddressByCep(cep);
      if (addr) {
        form.setValue("locationCity", addr.city);
        form.setValue("locationState", addr.state.trim().toUpperCase());
        form.setValue("locationNeighborhood", addr.neighborhood);
      }
    } finally {
      setCepLoading(false);
    }
  }

  function onSubmit(values: AddressFormValues) {
    const locationNumber = (() => {
      const v = values.locationNumber.trim();
      const n = parseInt(v, 10);
      return Number.isNaN(n) ? v : n;
    })();

    const payload: UpdateCompanyPayload = {
      locationZipcode: onlyDigits(values.locationZipcode),
      locationCity: values.locationCity.trim(),
      locationState: values.locationState.trim().toUpperCase(),
      locationNeighborhood: values.locationNeighborhood.trim(),
      locationNumber,
      locationComplement: values.locationComplement?.trim() || null,
      locationAddress: values.locationCity.trim(),
    };
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Endereço</CardTitle>
        <p className="text-sm text-muted-foreground">
          Localização da sede ou escritório principal.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="locationZipcode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CEP</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="00000-000"
                        maxLength={9}
                        onChange={(e) => field.onChange(parseZipcode(e.target.value))}
                        value={formatZipcode(field.value ?? "")}
                        disabled={isSaving}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleBuscarCep();
                          }
                        }}
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBuscarCep}
                      disabled={isSaving || cepLoading}
                    >
                      {cepLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Search className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline">Buscar CEP</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="locationCity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cidade</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSaving} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="locationState"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>UF</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                        onBlur={field.onBlur}
                        disabled={isSaving}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        aria-label="Estado (UF)"
                      >
                        <option value="">Selecione</option>
                        {UF_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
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
              name="locationNeighborhood"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bairro</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="locationNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="locationComplement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Complemento (opcional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar endereço"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
