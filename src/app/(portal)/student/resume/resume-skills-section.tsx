"use client";

import { useState, useMemo } from "react";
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
import { skillService, type SkillRecord } from "@/services/skill-service";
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
  const [skillTypeTab, setSkillTypeTab] = useState<"hard" | "soft">("hard");
  const skills = student.skills ?? [];

  const { data: skillsResponse } = useQuery({
    queryKey: ["skills", "list"],
    queryFn: () => skillService.findMany({ limit: 100 }),
  });

  const skillOptions: SkillRecord[] = skillsResponse?.records ?? [];
  const hardSkills = useMemo(
    () => skillOptions.filter((s) => s.type === "hard"),
    [skillOptions]
  );
  const softSkills = useMemo(
    () => skillOptions.filter((s) => s.type === "soft"),
    [skillOptions]
  );

  const hardSkillItems = useMemo(
    () => hardSkills.map((s) => ({ value: s.id, label: s.name })),
    [hardSkills]
  );
  const softSkillItems = useMemo(
    () => softSkills.map((s) => ({ value: s.id, label: s.name })),
    [softSkills]
  );
  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: { skillId: "", level: "" },
  });

  function openAdd() {
    setEditingIndex(null);
    setSkillTypeTab("hard");
    form.reset({ skillId: "", level: "" });
    setModalOpen(true);
  }

  function openEdit(index: number) {
    const s = skills[index];
    setEditingIndex(index);
    const type = getSkillType(s.skillId);
    setSkillTypeTab(type === "hard" ? "hard" : type === "soft" ? "soft" : "hard");
    form.reset({
      skillId: s.skillId,
      level: s.level,
    });
    setModalOpen(true);
  }

  function getSkillType(skillId: string): "hard" | "soft" | "other" {
    const skill = skillOptions.find((o) => o.id === skillId);
    if (skill?.type === "hard") return "hard";
    if (skill?.type === "soft") return "soft";
    return "other";
  }

  function remove(index: number) {
    const next = skills.filter((_, i) => i !== index).map((s) => {
      delete s.skill;
      return s;
    });

    onSave({ skills: next } as UpdateStudentPayload);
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
      next = next.map((s) => {
        delete s.skill;
        return s;
      });

      await onSave({ skills: next } as UpdateStudentPayload);
      setModalOpen(false);
      form.reset({ skillId: "", level: "" });
    } catch {
    }
  }

  const hardSkillsList = useMemo(
    () =>
      skills
        .map((s, index) => ({ s, index }))
        .filter(({ s }) => getSkillType(s.skillId) === "hard"),
    [skills, skillOptions]
  );
  const softSkillsList = useMemo(
    () =>
      skills
        .map((s, index) => ({ s, index }))
        .filter(({ s }) => getSkillType(s.skillId) === "soft"),
    [skills, skillOptions]
  );
  const otherSkillsList = useMemo(
    () =>
      skills
        .map((s, index) => ({ s, index }))
        .filter(({ s }) => getSkillType(s.skillId) === "other"),
    [skills, skillOptions]
  );

  function renderSkillItem(
    s: (typeof skills)[0],
    index: number
  ) {
    return (
      <li
        key={index}
        className="flex items-start justify-between gap-2 rounded-lg border p-4"
      >
        <div>
          <p className="font-medium">
            {s.skill?.name ??
              skillOptions.find((o) => o.id === s.skillId)?.name ??
              s.skillId}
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
    );
  }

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
            <div className="flex flex-col gap-6">
              {hardSkillsList.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Hard skills
                  </span>
                  <ul className="flex flex-col gap-3">
                    {hardSkillsList.map(({ s, index }) => renderSkillItem(s, index))}
                  </ul>
                </div>
              )}
              {softSkillsList.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Soft skills
                  </span>
                  <ul className="flex flex-col gap-3">
                    {softSkillsList.map(({ s, index }) => renderSkillItem(s, index))}
                  </ul>
                </div>
              )}
              {otherSkillsList.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Outras habilidades
                  </span>
                  <ul className="flex flex-col gap-3">
                    {otherSkillsList.map(({ s, index }) => renderSkillItem(s, index))}
                  </ul>
                </div>
              )}
            </div>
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
                <div className="space-y-2">
                  <FormLabel>Tipo de habilidade</FormLabel>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={skillTypeTab === "hard" ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setSkillTypeTab("hard");
                        const currentSkillId = form.getValues("skillId");
                        if (currentSkillId && getSkillType(currentSkillId) !== "hard") {
                          form.setValue("skillId", "");
                        }
                      }}
                    >
                      Hard skill
                    </Button>
                    <Button
                      type="button"
                      variant={skillTypeTab === "soft" ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setSkillTypeTab("soft");
                        const currentSkillId = form.getValues("skillId");
                        if (currentSkillId && getSkillType(currentSkillId) !== "soft") {
                          form.setValue("skillId", "");
                        }
                      }}
                    >
                      Soft skill
                    </Button>
                  </div>
                </div>
                <FormField
                  control={form.control}
                  name="skillId"
                  render={({ field }) => {
                    const items =
                      skillTypeTab === "hard" ? hardSkillItems : softSkillItems;
                    const currentValue =
                      items.find((o) => o.value === field.value) ?? null;
                    const valueInCurrentTab = currentValue;
                    return (
                      <FormItem>
                        <FormLabel>Habilidade *</FormLabel>
                        <FormControl>
                          <Combobox
                            items={items}
                            value={valueInCurrentTab}
                            onValueChange={(opt) => field.onChange(opt?.value ?? "")}
                            itemToStringValue={(opt) => opt.label}
                            isItemEqualToValue={(a, b) => a?.value === b?.value}
                          >
                            <ComboboxInput
                              placeholder={
                                skillTypeTab === "hard"
                                  ? "Selecione a hard skill"
                                  : "Selecione a soft skill"
                              }
                            />
                            <ComboboxContent>
                              <ComboboxEmpty>
                                {skillTypeTab === "hard"
                                  ? "Nenhuma hard skill encontrada."
                                  : "Nenhuma soft skill encontrada."}
                              </ComboboxEmpty>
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
                    );
                  }}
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
