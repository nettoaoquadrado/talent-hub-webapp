"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type {
  Student,
  UpdateStudentPayload,
  StudentCertification,
} from "@/services/student-service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const certificationSchema = z.object({
  name: z.string().min(1, "Obrigatório"),
  issuingOrganization: z.string().min(1, "Obrigatório"),
  issueDate: z.string().min(1, "Obrigatório"),
  hasExpiration: z.boolean(),
  expirationDate: z.string().optional(),
  credentialId: z.string().optional(),
  credentialUrl: z.string().url("URL inválida").optional().or(z.literal("")),
});

type CertificationFormValues = z.infer<typeof certificationSchema>;

const emptyForm: CertificationFormValues = {
  name: "",
  issuingOrganization: "",
  issueDate: "",
  hasExpiration: false,
  expirationDate: "",
  credentialId: "",
  credentialUrl: "",
};

export function ResumeCertificationsSection({
  student,
  onSave,
  isSaving,
}: {
  student: Student;
  onSave: (payload: UpdateStudentPayload) => void | Promise<void>;
  isSaving: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const certifications = student.certifications ?? [];

  const form = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationSchema),
    defaultValues: emptyForm,
  });

  function openAdd() {
    setEditingIndex(null);
    form.reset(emptyForm);
    setModalOpen(true);
  }

  function openEdit(index: number) {
    const c = certifications[index];
    setEditingIndex(index);
    form.reset({
      name: c.name,
      issuingOrganization: c.issuingOrganization,
      issueDate: String(c.issueDate).slice(0, 10),
      hasExpiration: c.hasExpiration,
      expirationDate: c.expirationDate ? String(c.expirationDate).slice(0, 10) : "",
      credentialId: c.credentialId ?? "",
      credentialUrl: c.credentialUrl ?? "",
    });
    setModalOpen(true);
  }

  function remove(index: number) {
    const next = certifications.filter((_, i) => i !== index);
    onSave({ certifications: next } as UpdateStudentPayload);
  }

  async function onSubmit(values: CertificationFormValues) {
    const newCert: StudentCertification = {
      name: values.name,
      issuingOrganization: values.issuingOrganization,
      issueDate: values.issueDate,
      hasExpiration: values.hasExpiration,
      expirationDate: values.expirationDate || null,
      credentialId: values.credentialId || null,
      credentialUrl: values.credentialUrl || null,
    };
    let next: StudentCertification[];
    if (editingIndex !== null) {
      next = certifications.map((c, i) => (i === editingIndex ? newCert : c));
    } else {
      next = [...certifications, newCert];
    }
    try {
      await onSave({ certifications: next } as UpdateStudentPayload);
      setModalOpen(false);
      form.reset(emptyForm);
    } catch {
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Certificados e cursos</CardTitle>
          <p className="text-sm text-muted-foreground">
            Certificações e cursos de formação. Adicione ou edite itens.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {certifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum certificado cadastrado. Clique em Adicionar para incluir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {certifications.map((c, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-2 rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-sm text-muted-foreground">{c.issuingOrganization}</p>
                    <p className="text-xs text-muted-foreground">
                      Emissão: {String(c.issueDate).slice(0, 10)}
                      {c.expirationDate
                        ? ` • Validade: ${String(c.expirationDate).slice(0, 10)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(index)}
                      aria-label="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      aria-label="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button type="button" variant="outline" onClick={openAdd} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Adicionar certificado
          </Button>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen} modal={false}>
        <DialogContent className="sm:max-w-md p-0" showCloseButton>
          <DialogHeader>
            <DialogTitle>
              {editingIndex !== null ? "Editar certificado" : "Novo certificado"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do certificado *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex.: AWS Solutions Architect" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="issuingOrganization"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organização emissora *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex.: Amazon Web Services" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="issueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de emissão *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hasExpiration"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">Possui validade</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expirationDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de validade</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="credentialId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ID do credential</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex.: ABC123XYZ" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="credentialUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL do credential</FormLabel>
                    <FormControl>
                      <Input type="url" {...field} placeholder="https://..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {editingIndex !== null ? "Salvar" : "Adicionar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
