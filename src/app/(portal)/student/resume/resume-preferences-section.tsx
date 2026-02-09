"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState, useRef, KeyboardEvent } from "react";
import { X, ChevronDown } from "lucide-react";
import type { Student, UpdateStudentPayload } from "@/services/student-service";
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
import { Label } from "@/components/ui/label";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
} from "@/lib/student-form-options";
import { cn } from "@/lib/utils";

const preferencesSchema = z.object({
  salaryExpectationMin: z.union([z.number(), z.nan(), z.string()]).optional(),
  workModels: z.array(z.string()).optional(),
  contractTypes: z.array(z.string()).optional(),
  availableForRelocation: z.boolean().optional(),
  availabilityToStart: z.boolean().optional(),
  isAutoApplyEnabled: z.boolean().optional(),
});

type PreferencesFormValues = z.infer<typeof preferencesSchema>;

function MultiSelectDropdown({
  label,
  value,
  options,
  onChange,
  placeholder = "Selecione",
  className,
}: {
  label: string;
  value: string[];
  options: { value: string; label: string }[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const selectedLabels = value
    .map((v) => options.find((o) => o.value === v)?.label)
    .filter(Boolean) as string[];
  const triggerLabel =
    selectedLabels.length > 0 ? selectedLabels.join(", ") : placeholder;

  function toggleOption(optValue: string) {
    if (value.includes(optValue)) {
      onChange(value.filter((v) => v !== optValue));
    } else {
      onChange([...value, optValue]);
    }
  }

  return (
    <div className={cn("space-y-2", className)} ref={ref}>
      <Label>{label}</Label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-left text-sm shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <span className={selectedLabels.length === 0 ? "text-muted-foreground" : ""}>
          {triggerLabel}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 opacity-50", open && "rotate-180")} />
      </button>
      {open && (
        <div className="z-10 mt-1 max-h-48 overflow-auto rounded-md border border-input bg-popover p-1 shadow-md">
          {options.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
            >
              <input
                type="checkbox"
                checked={value.includes(opt.value)}
                onChange={() => toggleOption(opt.value)}
                className="h-4 w-4 rounded border-input"
              />
              {opt.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResumePreferencesSection({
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
  const [chipInput, setChipInput] = useState("");
  const [targetRoles, setTargetRoles] = useState<string[]>([]);

  const form = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      salaryExpectationMin: undefined,
      workModels: [],
      contractTypes: [],
      availableForRelocation: undefined,
      availabilityToStart: undefined,
      isAutoApplyEnabled: true,
    },
  });

  useEffect(() => {
    if (!student) return;
    form.reset({
      salaryExpectationMin: student.salaryExpectationMin
        ? Number(student.salaryExpectationMin)
        : undefined,
      workModels: student.workModels ?? [],
      contractTypes: student.contractTypes ?? [],
      availableForRelocation: student.availableForRelocation ?? undefined,
      availabilityToStart: student.availabilityToStart ?? undefined,
      isAutoApplyEnabled: student.isAutoApplyEnabled ?? true,
    });
    setTargetRoles(Array.isArray(student.targetRoles) ? student.targetRoles : []);
  }, [student, form]);

  function addChip() {
    const v = chipInput.trim();
    if (v && !targetRoles.includes(v)) {
      setTargetRoles((prev) => [...prev, v]);
      setChipInput("");
    }
  }

  function removeChip(index: number) {
    setTargetRoles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleChipKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addChip();
    }
  }

  function onSubmit(values: PreferencesFormValues) {
    onSave({
      enrollmentNumber: student.enrollmentNumber,
      fullName: student.fullName,
      salaryExpectationMin:
        values.salaryExpectationMin !== undefined && values.salaryExpectationMin !== ""
          ? Number(values.salaryExpectationMin)
          : null,
      workModels: values.workModels?.length ? values.workModels : undefined,
      contractTypes: values.contractTypes?.length ? values.contractTypes : undefined,
      availableForRelocation: values.availableForRelocation ?? null,
      availabilityToStart: values.availabilityToStart ?? null,
      isAutoApplyEnabled: values.isAutoApplyEnabled ?? null,
      targetRoles: targetRoles.length ? targetRoles : undefined,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferências</CardTitle>
        <p className="text-sm text-muted-foreground">
          Cargos de interesse, pretensão salarial, modelo de trabalho e disponibilidade.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label>Cargos de interesse</Label>
              <div className="flex flex-wrap gap-2 rounded-md border border-input p-2">
                {targetRoles.map((role, index) => (
                  <span
                    key={`${role}-${index}`}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary"
                  >
                    {role}
                    <button
                      type="button"
                      onClick={() => removeChip(index)}
                      className="rounded-full p-0.5 hover:bg-primary/20"
                      aria-label={`Remover ${role}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                <Input
                  placeholder="Digite e pressione Enter"
                  value={chipInput}
                  onChange={(e) => setChipInput(e.target.value)}
                  onKeyDown={handleChipKeyDown}
                  onBlur={addChip}
                  className="h-8 min-w-[180px] flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="salaryExpectationMin"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Pretensão salarial mínima (R$)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(e.target.value ? Number(e.target.value) : undefined)
                      }
                      placeholder="0,00"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="workModels"
                render={({ field }) => (
                  <FormItem>
                    <MultiSelectDropdown
                      label="Modelo de trabalho"
                      value={field.value ?? []}
                      options={WORK_MODEL_OPTIONS}
                      onChange={field.onChange}
                      placeholder="Selecione o(s) modelo(s)"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contractTypes"
                render={({ field }) => (
                  <FormItem>
                    <MultiSelectDropdown
                      label="Tipo de contrato"
                      value={field.value ?? []}
                      options={CONTRACT_TYPE_OPTIONS}
                      onChange={field.onChange}
                      placeholder="Selecione o(s) tipo(s)"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex flex-wrap gap-6 flex-col sm:flex-row">
              <FormField
                control={form.control}
                name="isAutoApplyEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value ?? true}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Candidatura automática ativada
                    </FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="availableForRelocation"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value ?? false}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Disponível para realocação
                    </FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="availabilityToStart"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value ?? false}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Disponibilidade para início imediato
                    </FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar preferências"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
