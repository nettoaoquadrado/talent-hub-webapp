"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { Student, UpdateStudentPayload } from "@/services/student-service";
import { formatZipcode, parseZipcode, fetchAddressByCep } from "@/lib/viacep";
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
  addressZipCode: z.string().optional(),
  addressStreet: z.string().optional(),
  addressNeighborhood: z.string().optional(),
  addressNumber: z.string().optional(),
  addressComplement: z.string().optional(),
  addressState: z.string().optional(),
  addressCity: z.string().optional(),
  addressCountry: z.string().optional(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export function ResumeAddressSection({
  student,
  onSave,
  isSaving,
  saveError,
}: {
  student: Student;
  onSave: (payload: UpdateStudentPayload) => void;
  isSaving: boolean;
  saveError: string | null;
}) {
  const [cepLoading, setCepLoading] = useState(false);

  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      addressZipCode: "",
      addressStreet: "",
      addressNeighborhood: "",
      addressNumber: "",
      addressComplement: "",
      addressState: "",
      addressCity: "",
      addressCountry: "",
    },
  });

  useEffect(() => {
    if (!student) return;
    form.reset({
      addressZipCode: student.addressZipCode ? parseZipcode(student.addressZipCode) : "",
      addressStreet: student.addressStreet ?? "",
      addressNeighborhood: student.addressNeighborhood ?? "",
      addressNumber: student.addressNumber ?? "",
      addressComplement: student.addressComplement ?? "",
      addressState: student.addressState ?? "",
      addressCity: student.addressCity ?? "",
      addressCountry: student.addressCountry ?? "",
    });
  }, [student, form]);

  async function handleFetchCep() {
    const cep = form.getValues("addressZipCode");
    const digits = parseZipcode(typeof cep === "string" ? cep : "");
    if (digits.length !== 8) return;
    setCepLoading(true);
    try {
      const addr = await fetchAddressByCep(cep ?? "");
      if (addr) {
        form.setValue("addressStreet", addr.street);
        form.setValue("addressNeighborhood", addr.neighborhood);
        form.setValue("addressCity", addr.city);
        form.setValue("addressState", addr.state);
        form.setValue("addressCountry", "Brasil");
      }
    } finally {
      setCepLoading(false);
    }
  }

  function onSubmit(values: AddressFormValues) {
    const payload = {
      addressZipCode: values.addressZipCode || null,
      addressStreet: values.addressStreet || null,
      addressNeighborhood: values.addressNeighborhood || null,
      addressNumber: values.addressNumber || null,
      addressComplement: values.addressComplement || null,
      addressState: values.addressState || null,
      addressCity: values.addressCity || null,
      addressCountry: values.addressCountry || null,
    } as unknown as UpdateStudentPayload;
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Endereço</CardTitle>
        <p className="text-sm text-muted-foreground">
          Informações de localização para contato e oportunidades.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="addressZipCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CEP</FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input
                          placeholder="00000-000"
                          value={formatZipcode(field.value ?? "")}
                          onChange={(e) => {
                            const digits = parseZipcode(e.target.value);
                            field.onChange(digits);
                          }}
                          onBlur={() => {
                            field.onBlur();
                            const digits = parseZipcode(field.value ?? "");
                            if (digits.length === 8) handleFetchCep();
                          }}
                          maxLength={9}
                          inputMode="numeric"
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleFetchCep}
                          disabled={cepLoading || parseZipcode(field.value ?? "").length !== 8}
                          className="shrink-0"
                        >
                          {cepLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Buscar"
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="addressStreet"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logradouro</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Rua, avenida..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="addressNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nº" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="addressComplement"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Complemento</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Apto, bloco..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="addressNeighborhood"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Bairro</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Bairro" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="addressCity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cidade</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Cidade" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="addressState"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado (UF)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="SP" maxLength={2} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="addressCountry"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>País</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Brasil" />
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
