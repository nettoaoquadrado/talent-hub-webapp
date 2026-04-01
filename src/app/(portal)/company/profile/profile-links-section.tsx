"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import type { CompanyRecord, UpdateCompanyPayload } from "@/services/company-service";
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

const linksSchema = z.object({
  websiteUrl: z.string().url("URL inválida.").optional().or(z.literal("")),
  linkedinUrl: z.string().url("URL inválida.").optional().or(z.literal("")),
});

type LinksFormValues = z.infer<typeof linksSchema>;

export function ProfileLinksSection({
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
  const form = useForm<LinksFormValues>({
    resolver: zodResolver(linksSchema),
    defaultValues: {
      websiteUrl: "",
      linkedinUrl: "",
    },
  });

  useEffect(() => {
    if (!company) return;
    form.reset({
      websiteUrl: company.websiteUrl ?? "",
      linkedinUrl: company.linkedinUrl ?? "",
    });
  }, [company, form]);

  function onSubmit(data: LinksFormValues) {
    const payload: UpdateCompanyPayload = {
      websiteUrl: data.websiteUrl?.trim() || null,
      linkedinUrl: data.linkedinUrl?.trim() || null,
    };
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Links</CardTitle>
        <p className="text-sm text-muted-foreground">
          Site oficial e página do LinkedIn da empresa.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="websiteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Site (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://..."
                      {...field}
                      value={field.value ?? ""}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="linkedinUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LinkedIn (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://linkedin.com/..."
                      {...field}
                      value={field.value ?? ""}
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
              {isSaving ? "Salvando..." : "Salvar links"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
