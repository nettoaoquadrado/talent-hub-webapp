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

const contactSchema = z.object({
  contactEmail: z.string().email("E-mail de contato inválido."),
  contactPhone: z
    .string()
    .min(10, "Telefone deve ter 10 ou 11 dígitos.")
    .refine((v) => /^\d{10,11}$/.test(v.replace(/\D/g, "")), "Use apenas números."),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ProfileContactSection({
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
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      contactEmail: "",
      contactPhone: "",
    },
  });

  useEffect(() => {
    if (!company) return;
    form.reset({
      contactEmail: company.contactEmail ?? "",
      contactPhone: company.contactPhone ?? "",
    });
  }, [company, form]);

  function onSubmit(data: ContactFormValues) {
    const payload: UpdateCompanyPayload = {
      contactEmail: data.contactEmail.trim(),
      contactPhone: onlyDigits(data.contactPhone) || null,
    };
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contato</CardTitle>
        <p className="text-sm text-muted-foreground">
          E-mail e telefone para contato com candidatos.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="contactEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-mail de contato</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Telefone</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(11) 99999-9999"
                      {...field}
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
              {isSaving ? "Salvando..." : "Salvar contato"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
