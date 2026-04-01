"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  SENIORITY_OPTIONS,
  BENEFIT_OPTIONS,
  JOB_OPENING_STATUS_OPTIONS,
  UF_OPTIONS,
} from "@/lib/student-form-options";
import { cn } from "@/lib/utils";
import { fetchAddressByCep, formatZipcode, parseZipcode } from "@/lib/viacep";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createJobSchema,
  type CreateJobFormValues,
} from "./job-form-schema";

function RequirementsInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const maxItems = 20;
  function add() {
    if (value.length >= maxItems) return;
    onChange([...value, ""]);
  }
  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }
  function update(i: number, v: string) {
    const next = [...value];
    next[i] = v;
    onChange(next);
  }
  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input
            placeholder={placeholder}
            value={item}
            onChange={(e) => update(i, e.target.value)}
            className="flex-1"
            maxLength={500}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            onClick={() => remove(i)}
            disabled={value.length === 0}
            title="Remover"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={add}
        disabled={value.length >= maxItems}
      >
        <Plus className="h-4 w-4 mr-1" />
        Adicionar requisito {value.length > 0 && `(${value.length}/${maxItems})`}
      </Button>
    </div>
  );
}

function OtherBenefitsInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  function add() {
    onChange([...value, ""]);
  }
  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }
  function update(i: number, v: string) {
    const next = [...value];
    next[i] = v;
    onChange(next);
  }
  return (
    <div className="space-y-2">
      {value.length === 0 ? (
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="h-4 w-4 mr-1" />
          Adicionar benefício
        </Button>
      ) : (
        <>
          {value.map((item, i) => (
            <div key={i} className="flex gap-2">
              <Input
                placeholder={placeholder}
                value={item}
                onChange={(e) => update(i, e.target.value)}
                className="flex-1"
                maxLength={100}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                onClick={() => remove(i)}
                title="Remover"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={add}>
            <Plus className="h-4 w-4 mr-1" />
            Adicionar outro benefício
          </Button>
        </>
      )}
    </div>
  );
}

const WIZARD_STEPS = [
  { id: 0, title: "Informações básicas", fields: ["title", "status", "description", "requirements", "acceptAutoApply", "startDate", "endDate"] as const },
  { id: 1, title: "Tipo e remuneração", fields: ["workModel", "contractType", "degreeType", "seniority", "salary", "salaryMin", "salaryMax"] as const },
  { id: 2, title: "Localização", fields: ["locationZipCode", "locationStreet", "locationNumber", "locationComplement", "locationNeighborhood", "locationCity", "locationState", "locationCountry"] as const },
  { id: 3, title: "Experiência e perfil", fields: ["minExperience", "minAge", "maxAge", "requireCompleteGraduation", "availableForRelocation"] as const },
  { id: 4, title: "Benefícios", fields: ["benefits", "otherBenefits"] as const },
] as const;
const TOTAL_STEPS = WIZARD_STEPS.length;

export interface JobFormWizardProps {
  initialValues: CreateJobFormValues;
  onSubmit: (values: CreateJobFormValues) => void;
  mode: "create" | "edit";
  isSubmitting: boolean;
  cancelHref: string;
}

export function JobFormWizard({
  initialValues,
  onSubmit,
  mode,
  isSubmitting,
  cancelHref,
}: JobFormWizardProps) {
  const form = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: initialValues,
  });

  const [step, setStep] = useState(0);
  const [cepLoading, setCepLoading] = useState(false);
  const currentStepConfig = WIZARD_STEPS[step];
  const isFirstStep = step === 0;
  const isLastStep = step === TOTAL_STEPS - 1;

  async function handleNext() {
    const valid = await form.trigger([...currentStepConfig.fields as unknown as (keyof CreateJobFormValues)[]]);
    if (valid) setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }

  function handlePrev() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSearchCep() {
    const cep = form.getValues("addressZipCode");
    const digits = parseZipcode(cep ?? "");
    if (digits.length !== 8) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return;
    }
    setCepLoading(true);
    try {
      const address = await fetchAddressByCep(digits);
      if (address) {
        form.setValue("addressStreet", address.street);
        form.setValue("addressNeighborhood", address.neighborhood);
        form.setValue("addressCity", address.city);
        form.setValue("addressState", address.state.trim().toUpperCase());
        form.setValue("addressZipCode", formatZipcode(digits));
        toast.success("Endereço preenchido pelo CEP.");
      } else {
        toast.error("CEP não encontrado.");
      }
    } catch {
      toast.error("Erro ao buscar CEP. Tente novamente.");
    } finally {
      setCepLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="sr-only">
        <h2>{mode === "create" ? "Formulário de criação de vaga" : "Formulário de edição de vaga"}</h2>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="mb-8 relative px-2 sm:px-4" aria-label="Progresso do formulário">
          <div className="absolute left-4 right-4 top-4 h-0.5 bg-muted sm:left-8 sm:right-8" />
          <div
            className="absolute left-4 top-4 h-0.5 bg-primary transition-all duration-300 ease-out sm:left-8"
            style={{
              width:
                step >= TOTAL_STEPS - 1
                  ? "calc(100% - 2rem)"
                  : `calc(${(step / (TOTAL_STEPS - 1)) * 100}% - ${(step / (TOTAL_STEPS - 1)) * 2}rem)`,
            }}
          />
          <div className="relative grid grid-cols-5 gap-2 sm:gap-4 w-full">
            {WIZARD_STEPS.map((s, i) => (
              <div
                key={s.id}
                className="flex flex-col items-center gap-2 min-w-0"
              >
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ring-4 ring-background",
                    i < step
                      ? "bg-primary text-primary-foreground"
                      : i === step
                        ? "border-2 border-primary bg-primary text-primary-foreground"
                        : "border border-border bg-muted text-muted-foreground"
                  )}
                >
                  {i < step ? "✓" : i + 1}
                </div>
                <span
                  className={cn(
                    "text-xs font-medium text-center leading-tight hidden sm:block",
                    i <= step ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {s.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Form {...form}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isLastStep) {
                form.handleSubmit(onSubmit)(e);
              }
            }}
            className="space-y-8"
          >
            {step === 0 && (
              <section className="space-y-4 animate-in fade-in duration-200">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Informações básicas</h3>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Título *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex.: Desenvolvedor Full Stack" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {mode === "edit" && (
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <FormControl>
                          <select
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value || undefined)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">—</option>
                            {JOB_OPENING_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição *</FormLabel>
                      <FormControl>
                        <textarea
                          className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          placeholder="Descreva a vaga..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requisitos (opcional, 3–500 caracteres cada, até 20)</FormLabel>
                      <FormControl>
                        <RequirementsInput
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Ex.: Conhecimento em React"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="acceptAutoApply"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0 rounded-md border border-input p-4">
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={!!field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                          className="h-4 w-4 rounded border-input"
                        />
                      </FormControl>
                      <div className="grid gap-1.5 leading-none">
                        <FormLabel className="cursor-pointer font-medium">
                          Busca automática de candidatos
                        </FormLabel>
                        <p className="text-xs text-muted-foreground">
                          Permitir que o sistema busque e sugira estudantes para esta vaga automaticamente.
                        </p>
                      </div>
                    </FormItem>
                  )}
                />
                <h3 className="text-sm font-semibold text-foreground border-b pb-2 pt-2">Datas</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de início *</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value ?? "")}
                          />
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
                        <FormLabel>Data de término *</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value ?? "")}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>
            )}

            {step === 1 && (
              <section className="space-y-4 animate-in fade-in duration-200">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Tipo de vaga</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="workModel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Modelo de trabalho</FormLabel>
                        <FormControl>
                          <select
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value || undefined)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">—</option>
                            {WORK_MODEL_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="contractType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo de contrato</FormLabel>
                        <FormControl>
                          <select
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value || undefined)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">—</option>
                            {CONTRACT_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="degreeType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Escolaridade</FormLabel>
                        <FormControl>
                          <select
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value || undefined)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">—</option>
                            {DEGREE_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="seniority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Senioridade</FormLabel>
                        <FormControl>
                          <select
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value || undefined)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">—</option>
                            {SENIORITY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <h3 className="text-sm font-semibold text-foreground border-b pb-2 mt-6">Remuneração</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="salaryMin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salário mín. (R$)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            step={0.01}
                            placeholder="Ex.: 2000"
                            value={field.value === undefined || field.value === "" ? "" : Number(field.value)}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v === "" ? undefined : (Number(v) as unknown as string));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="salaryMax"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salário máx. (R$)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            step={0.01}
                            placeholder="Ex.: 5000"
                            value={field.value === undefined || field.value === "" ? "" : Number(field.value)}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v === "" ? undefined : (Number(v) as unknown as string));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>
            )}

            {step === 2 && (
              <section className="space-y-4 animate-in fade-in duration-200">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Localização</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="addressZipCode"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-1">
                        <FormLabel>CEP</FormLabel>
                        <div className="flex gap-2">
                          <FormControl>
                            <Input
                              placeholder="Ex.: 01310-100"
                              value={formatZipcode(field.value as string)}
                              onChange={(e) => field.onChange(formatZipcode(e.target.value))}
                              maxLength={9}
                              className="flex-1"
                            />
                          </FormControl>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleSearchCep}
                            disabled={cepLoading || parseZipcode(field.value ?? "").length !== 8}
                            className="shrink-0"
                          >
                            {cepLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="addressStreet"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logradouro</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex.: Av. Paulista" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="addressNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Número</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ex.: 1000"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="addressComplement"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Complemento</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex.: Sala 101, Bloco A" {...field} value={field.value ?? ""} />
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
                    <FormItem>
                      <FormLabel>Bairro</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex.: Bela Vista" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="addressCity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cidade</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex.: São Paulo" {...field} value={field.value ?? ""} />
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
                          <select
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value)}
                            onBlur={field.onBlur}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                            aria-label="Estado (UF)"
                          >
                            <option value="">Selecione</option>
                            {UF_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="addressCountry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>País</FormLabel>
                        <FormControl>
                          <Input placeholder="Brasil" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="space-y-4 animate-in fade-in duration-200">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Experiência e perfil</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="minExperience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Experiência mín. (anos)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={50}
                            placeholder="0"
                            value={field.value === undefined || field.value === "" ? "" : Number(field.value)}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v === "" ? undefined : (Number(v) as unknown as string));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="minAge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idade mín. (anos)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={14}
                            max={100}
                            placeholder="—"
                            value={field.value === undefined || field.value === "" ? "" : Number(field.value)}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v === "" ? undefined : (Number(v) as unknown as string));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="maxAge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Idade máx. (anos)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={14}
                            max={100}
                            placeholder="—"
                            value={field.value === undefined || field.value === "" ? "" : Number(field.value)}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v === "" ? undefined : (Number(v) as unknown as string));
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex flex-wrap gap-4">
                  <FormField
                    control={form.control}
                    name="requireCompleteGraduation"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={!!field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                            className="h-4 w-4 rounded border-input"
                          />
                        </FormControl>
                        <FormLabel className="!mt-0 cursor-pointer">Exige graduação completa</FormLabel>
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
                            checked={!!field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                            className="h-4 w-4 rounded border-input"
                          />
                        </FormControl>
                        <FormLabel className="!mt-0 cursor-pointer">Disponível para realocação</FormLabel>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="space-y-4 animate-in fade-in duration-200">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Benefícios</h3>
                <FormField
                  control={form.control}
                  name="benefits"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Benefícios (opcional)</FormLabel>
                      <FormControl>
                        <div className="flex flex-wrap gap-3 border rounded-md p-3 bg-muted/30">
                          {BENEFIT_OPTIONS.map((opt) => (
                            <label key={opt.value} className="flex items-center gap-2 cursor-pointer text-sm">
                              <input
                                type="checkbox"
                                checked={field.value?.includes(opt.value) ?? false}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...(field.value ?? []), opt.value]
                                    : (field.value ?? []).filter((v) => v !== opt.value);
                                  field.onChange(next);
                                }}
                                className="h-4 w-4 rounded border-input"
                              />
                              {opt.label}
                            </label>
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="otherBenefits"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outros benefícios (texto livre, 3–100 caracteres)</FormLabel>
                      <FormControl>
                        <OtherBenefitsInput
                          value={field.value ?? []}
                          onChange={field.onChange}
                          placeholder="Ex.: Day off no aniversário"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
              <div className="flex gap-2">
                {!isFirstStep ? (
                  <Button type="button" variant="outline" onClick={handlePrev} className="gap-1">
                    <ChevronLeft className="h-4 w-4" />
                    Voltar
                  </Button>
                ) : (
                  <Button type="button" variant="outline" asChild>
                    <Link href={cancelHref}>Cancelar</Link>
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                {isLastStep ? (
                  <Button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => form.handleSubmit(onSubmit)()}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {mode === "create" ? "Criando..." : "Salvando..."}
                      </>
                    ) : (
                      mode === "create" ? "Criar vaga" : "Salvar alterações"
                    )}
                  </Button>
                ) : (
                  <Button type="button" onClick={handleNext} className="gap-1">
                    Próximo
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
