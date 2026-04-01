"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type {
  Student,
  UpdateStudentPayload,
  StudentExperience,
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
import { cn } from "@/lib/utils";

const experienceSchema = z.object({
  company: z.string().min(1, "Obrigatório"),
  position: z.string().min(1, "Obrigatório"),
  startDate: z.string().min(1, "Obrigatório"),
  endDate: z.string().optional(),
  description: z.string().optional(),
  isCurrentlyWorking: z.boolean(),
});

type ExperienceFormValues = z.infer<typeof experienceSchema>;

const emptyForm: ExperienceFormValues = {
  company: "",
  position: "",
  startDate: "",
  endDate: "",
  description: "",
  isCurrentlyWorking: false,
};

export function ResumeExperiencesSection({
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
  const experiences = student.experiences ?? [];

  const form = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: emptyForm,
  });

  function openAdd() {
    setEditingIndex(null);
    form.reset(emptyForm);
    setModalOpen(true);
  }
  
  function openEdit(index: number) {
    const exp = experiences[index];
    setEditingIndex(index);
    form.reset({
      company: exp.company,
      position: exp.position,
      startDate: String(exp.startDate).slice(0, 10),
      endDate: exp.endDate ? String(exp.endDate).slice(0, 10) : "",
      description: exp.description ?? "",
      isCurrentlyWorking: exp.isCurrentlyWorking,
    });
    setModalOpen(true);
  }

  function remove(index: number) {
    const next = experiences.filter((_, i) => i !== index);
    onSave({ experiences: next } as UpdateStudentPayload);
  } 

  async function onSubmit(values: ExperienceFormValues) {
    const newExp: StudentExperience = {
      company: values.company,
      position: values.position,
      startDate: values.startDate,
      endDate: values.endDate || null,
      description: values.description || null,
      isCurrentlyWorking: values.isCurrentlyWorking,
    };
    let next: StudentExperience[];
    if (editingIndex !== null) {
      next = experiences.map((e, i) => (i === editingIndex ? newExp : e));
    } else {
      next = [...experiences, newExp];
    }
    try {
      await onSave({ experiences: next } as UpdateStudentPayload);
      setModalOpen(false);
      form.reset(emptyForm);
    } catch {
      // Erro exibido via toast no page
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Experiências</CardTitle>
          <p className="text-sm text-muted-foreground">
            Sua trajetória profissional. Adicione ou edite itens.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {experiences.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma experiência cadastrada. Clique em Adicionar para incluir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {experiences.map((exp, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-2 rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">{exp.position}</p>
                    <p className="text-sm text-muted-foreground">{exp.company}</p>
                    <p className="text-xs text-muted-foreground">
                      {String(exp.startDate).slice(0, 10)}
                      {exp.endDate
                        ? ` – ${String(exp.endDate).slice(0, 10)}`
                        : exp.isCurrentlyWorking
                          ? " – Atual"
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
            Adicionar experiência
          </Button>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen} modal={false}>
        <DialogContent className="sm:max-w-md p-0" showCloseButton>
          <DialogHeader>
            <DialogTitle>
              {editingIndex !== null ? "Editar experiência" : "Nova experiência"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nome da empresa" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Seu cargo" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Início *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fim</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="isCurrentlyWorking"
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
                    <FormLabel className="!mt-0">Trabalho aqui atualmente</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <textarea
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                        {...field}
                        placeholder="Principais atividades"
                      />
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
