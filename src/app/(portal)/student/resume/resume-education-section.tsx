"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type {
  Student,
  UpdateStudentPayload,
  StudentEducation,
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
import {
  DEGREE_TYPE_OPTIONS,
  EDUCATION_STATUS_OPTIONS,
} from "@/lib/student-form-options";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function getLabel(value: string, options: { value: string; label: string }[]) {
  return options.find((o) => o.value === value)?.label ?? value;
}

function Select({
  value,
  options,
  onChange,
  className,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs",
        className
      )}
    >
      <option value="">Selecione</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

const educationSchema = z.object({
  institution: z.string().min(1, "Obrigatório"),
  degree: z.string().min(1, "Obrigatório"),
  fieldOfStudy: z.string().min(1, "Obrigatório"),
  startDate: z.string().min(1, "Obrigatório"),
  endDate: z.string().optional(),
  expectedGraduationDate: z.string().optional(),
  currentSemester: z.union([z.number(), z.nan()]).optional(),
  status: z.string().min(1, "Obrigatório"),
});

type EducationFormValues = z.infer<typeof educationSchema>;

const emptyForm: EducationFormValues = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startDate: "",
  endDate: "",
  expectedGraduationDate: "",
  currentSemester: undefined,
  status: "",
};

export function ResumeEducationSection({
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
  const educations = student.educations ?? [];

  const form = useForm<EducationFormValues>({
    resolver: zodResolver(educationSchema),
    defaultValues: emptyForm,
  });

  function openAdd() {
    setEditingIndex(null);
    form.reset(emptyForm);
    setModalOpen(true);
  }

  function openEdit(index: number) {
    const ed = educations[index];
    setEditingIndex(index);
    form.reset({
      institution: ed.institution,
      degree: ed.degree,
      fieldOfStudy: ed.fieldOfStudy,
      startDate: String(ed.startDate).slice(0, 10),
      endDate: ed.endDate ? String(ed.endDate).slice(0, 10) : "",
      expectedGraduationDate: ed.expectedGraduationDate
        ? String(ed.expectedGraduationDate).slice(0, 10)
        : "",
      currentSemester: ed.currentSemester ?? undefined,
      status: ed.status,
    });
    setModalOpen(true);
  }

  function remove(index: number) {
    const next = educations.filter((_, i) => i !== index);
    onSave({ educations: next } as UpdateStudentPayload);
  }

  async function onSubmit(values: EducationFormValues) {
    const newEd: StudentEducation = {
      institution: values.institution,
      degree: values.degree,
      fieldOfStudy: values.fieldOfStudy,
      startDate: values.startDate,
      endDate: values.endDate || null,
      expectedGraduationDate: values.expectedGraduationDate || null,
      currentSemester: values.currentSemester ?? null,
      status: values.status,
    };
    let next: StudentEducation[];
    if (editingIndex !== null) {
      next = educations.map((e, i) => (i === editingIndex ? newEd : e));
    } else {
      next = [...educations, newEd];
    }
    try {
      await onSave({ educations: next } as UpdateStudentPayload);
      setModalOpen(false);
      form.reset(emptyForm);
    } catch {
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Educação</CardTitle>
          <p className="text-sm text-muted-foreground">
            Formação acadêmica. Adicione ou edite itens.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {educations.length === 0 ? (
            <p className="text-sm text-muted-foreground"> 
              Nenhuma formação cadastrada. Clique em Adicionar para incluir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {educations.map((ed, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-2 rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">{ed.fieldOfStudy}</p>
                    <p className="text-sm text-muted-foreground">{ed.institution}</p>
                    <p className="text-xs text-muted-foreground">
                      {getLabel(ed.degree, DEGREE_TYPE_OPTIONS)} •{" "}
                      {getLabel(ed.status, EDUCATION_STATUS_OPTIONS)} •{" "}
                      {formatDate(ed.startDate)}
                      {ed.endDate ? ` – ${formatDate(ed.endDate)}` : ""}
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
            Adicionar formação
          </Button>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen} modal={false}>
        <DialogContent className="sm:max-w-md p-0" showCloseButton>
          <DialogHeader>
            <DialogTitle>
              {editingIndex !== null ? "Editar formação" : "Nova formação"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <FormField
                control={form.control}
                name="institution"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instituição *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nome da instituição" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="degree"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grau *</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        options={DEGREE_TYPE_OPTIONS}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fieldOfStudy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Curso / Área *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex.: Ciência da Computação" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status *</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        options={EDUCATION_STATUS_OPTIONS}
                        onChange={field.onChange}
                      />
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
                      <FormLabel>Conclusão</FormLabel>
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
                name="currentSemester"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Semestre atual (se cursando)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value ? Number(e.target.value) : undefined)
                        }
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
