"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type {
  Student,
  UpdateStudentPayload,
  StudentSkill,
} from "@/services/student-service";
import { api } from "@/services/api";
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
import { SKILL_LEVEL_OPTIONS } from "@/lib/student-form-options";
import { cn } from "@/lib/utils";

interface SkillOption {
  id: string;
  name: string;
  type?: string;
}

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

const skillSchema = z.object({
  skillId: z.string().uuid("Selecione uma habilidade"),
  level: z.string().min(1, "Obrigatório"),
});

type SkillFormValues = z.infer<typeof skillSchema>;

export function ResumeSkillsSection({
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
  const skills = student.skills ?? [];

  const { data: skillsResponse } = useQuery({
    queryKey: ["skills"],
    queryFn: async () => {
      const res = await api.get<{ records: SkillOption[] }>("/skills");
      return res.data;
    },
  });

  const skillOptions = skillsResponse?.records ?? [];

  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: { skillId: "", level: "" },
  });

  function openAdd() {
    setEditingIndex(null);
    form.reset({ skillId: "", level: "" });
    setModalOpen(true);
  }

  function openEdit(index: number) {
    const s = skills[index];
    setEditingIndex(index);
    form.reset({
      skillId: s.skillId,
      level: s.level,
    });
    setModalOpen(true);
  }

  function remove(index: number) {
    const next = skills.filter((_, i) => i !== index);
    onSave({ skills: next });
  }

  async function onSubmit(values: SkillFormValues) {
    const newSkill: StudentSkill = {
      skillId: values.skillId,
      level: values.level,
    };
    let next: StudentSkill[];
    if (editingIndex !== null) {
      next = skills.map((s, i) => (i === editingIndex ? newSkill : s));
    } else {
      next = [...skills, newSkill];
    }
    try {
      await onSave({ skills: next });
      setModalOpen(false);
      form.reset({ skillId: "", level: "" });
    } catch {
      // Erro exibido via toast no page
    }
  }

  const comboboxItems = skillOptions.map((opt) => ({
    value: opt.id,
    label: opt.name,
  }));

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Habilidades</CardTitle>
          <p className="text-sm text-muted-foreground">
            Habilidades e nível. Adicione ou edite itens.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {skills.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma habilidade cadastrada. Clique em Adicionar para incluir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {skills.map((s, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-2 rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">
                      {s.skill?.name ?? skillOptions.find((o) => o.id === s.skillId)?.name ?? s.skillId}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {getLabel(s.level, SKILL_LEVEL_OPTIONS)}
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
            Adicionar habilidade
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
              {editingIndex !== null ? "Editar habilidade" : "Nova habilidade"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                <FormField
                  control={form.control}
                  name="skillId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Habilidade *</FormLabel>
                      <FormControl>
                        <Combobox
                          items={comboboxItems}
                          value={
                            comboboxItems.find((o) => o.value === field.value) ?? null
                          }
                          onValueChange={(opt) => field.onChange(opt?.value ?? "")}
                          itemToStringValue={(opt) => opt.label}
                          isItemEqualToValue={(a, b) => a?.value === b?.value}
                        >
                          <ComboboxInput placeholder="Selecione a habilidade" />
                          <ComboboxContent>
                            <ComboboxEmpty>Nenhuma habilidade encontrada.</ComboboxEmpty>
                            <ComboboxList>
                              {comboboxItems.map((opt) => (
                                <ComboboxItem key={opt.value} value={opt}>
                                  {opt.label}
                                </ComboboxItem>
                              ))}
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
                  name="level"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nível *</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value}
                          options={SKILL_LEVEL_OPTIONS}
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
