"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type {
  Student,
  UpdateStudentPayload,
  StudentLanguage,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  LANGUAGE_OPTIONS,
  LANGUAGE_PROFICIENCY_OPTIONS,
} from "@/lib/student-form-options";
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

const languageSchema = z.object({
  language: z.string().min(1, "Obrigatório"),
  proficiency: z.string().min(1, "Obrigatório"),
});

type LanguageFormValues = z.infer<typeof languageSchema>;

const emptyForm: LanguageFormValues = {
  language: "",
  proficiency: "",
};

export function ResumeLanguagesSection({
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
  const languages = student.languages ?? [];

  const form = useForm<LanguageFormValues>({
    resolver: zodResolver(languageSchema),
    defaultValues: emptyForm,
  });

  function openAdd() {
    setEditingIndex(null);
    form.reset(emptyForm);
    setModalOpen(true);
  }

  function openEdit(index: number) {
    const lang = languages[index];
    setEditingIndex(index);
    form.reset({
      language: lang.language,
      proficiency: lang.proficiency,
    });
    setModalOpen(true);
  }

  function remove(index: number) {
    const next = languages.filter((_, i) => i !== index);
    onSave({ languages: next } as UpdateStudentPayload);
  }

  async function onSubmit(values: LanguageFormValues) {
    const newLang: StudentLanguage = {
      language: values.language,
      proficiency: values.proficiency,
    };
    let next: StudentLanguage[];
    if (editingIndex !== null) {
      next = languages.map((l, i) => (i === editingIndex ? newLang : l));
    } else {
      next = [...languages, newLang];
    }
    try {
      await onSave({ languages: next } as UpdateStudentPayload);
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
          <CardTitle>Idiomas</CardTitle>
          <p className="text-sm text-muted-foreground">
            Idiomas e nível de proficiência. Adicione ou edite itens.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {languages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum idioma cadastrado. Clique em Adicionar para incluir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {languages.map((lang, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-2 rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">
                      {getLabel(lang.language, LANGUAGE_OPTIONS)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {getLabel(lang.proficiency, LANGUAGE_PROFICIENCY_OPTIONS)}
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
            Adicionar idioma
          </Button>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen} modal={false}>
        <DialogContent
          className="sm:max-w-md p-0"
          showCloseButton
          onPointerDownOutside={(e) => {
            if ((e.target as HTMLElement).closest("[data-slot=combobox-content]"))
              e.preventDefault();
          }}
          onInteractOutside={(e) => {
            if ((e.target as HTMLElement).closest("[data-slot=combobox-content]"))
              e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {editingIndex !== null ? "Editar idioma" : "Novo idioma"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                <FormField
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Idioma *</FormLabel>
                      <FormControl>
                        <Combobox
                          items={LANGUAGE_OPTIONS}
                          value={
                            LANGUAGE_OPTIONS.find((o) => o.value === field.value) ?? null
                          }
                          onValueChange={(opt) => field.onChange(opt?.value ?? "")}
                          itemToStringValue={(opt) => opt.label}
                          isItemEqualToValue={(a, b) => a?.value === b?.value}
                        >
                          <ComboboxInput placeholder="Selecione o idioma" />
                          <ComboboxContent>
                            <ComboboxEmpty>Nenhum idioma encontrado.</ComboboxEmpty>
                            <ComboboxList>
                              {(opt: { value: string; label: string }) => (
                                <ComboboxItem key={opt.value} value={opt}>
                                  {opt.label}
                                </ComboboxItem>
                              )}
                            </ComboboxList>
                          </ComboboxContent>
                        </Combobox>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="proficiency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Proficiência *</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value}
                          options={LANGUAGE_PROFICIENCY_OPTIONS}
                          onChange={field.onChange}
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
