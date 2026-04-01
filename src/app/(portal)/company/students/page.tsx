"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { studentService, type Student, type FindManyStudentsParams } from "@/services/student-service";
import { skillService, type SkillRecord } from "@/services/skill-service";
import { getApiErrorMessage } from "@/services/api";
import { Users, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FilterSection } from "@/components/listing/filter-section";
import { WORK_MODEL_OPTIONS, CONTRACT_TYPE_OPTIONS, UF_OPTIONS } from "@/lib/student-form-options";

function educationSummary(student: Student): string {
  const educations = student.educations;
  if (!educations?.length) return "—";
  const first = educations[0];
  return [first.degree, first.fieldOfStudy, first.institution].filter(Boolean).join(" · ") || "—";
}

function skillsSummary(student: Student, max = 3): string {
  const skills = student.skills;
  if (!skills?.length) return "—";
  const names = skills
    .slice(0, max)
    .map((s) => s.skill?.name ?? "")
    .filter(Boolean);
  return names.length ? names.join(", ") : "—";
}

function locationText(student: Student): string {
  const city = (student as unknown as { addressCity?: string }).addressCity ?? (student as unknown as { locationCity?: string }).locationCity;
  const state = (student as unknown as { addressState?: string }).addressState ?? (student as unknown as { locationState?: string }).locationState;
  if (city && state) return `${city}, ${state}`;
  if (city) return city;
  if (state) return state;
  return "—";
}

const PER_PAGE = 10;

type AppliedFilters = Omit<FindManyStudentsParams, "limit" | "offset">;

function buildParamsFromForm(form: {
  fullName: string;
  addressCity: string;
  addressState: string;
  maxSalaryBudget: string;
  workModels: string[];
  contractTypes: string[];
  availableForRelocation: boolean | undefined;
  availabilityToStart: boolean | undefined;
  skillIds: string[];
}): AppliedFilters {
  const params: AppliedFilters = {};
  if (form.fullName.trim()) params.fullName = form.fullName.trim();
  if (form.addressCity.trim()) params.addressCity = form.addressCity.trim();
  if (form.addressState.trim()) params.addressState = form.addressState.trim().toUpperCase();
  const salary = form.maxSalaryBudget.trim() ? Number(form.maxSalaryBudget) : undefined;
  if (salary != null && !Number.isNaN(salary)) params.maxSalaryBudget = salary;
  if (form.workModels.length) params.workModels = form.workModels;
  if (form.contractTypes.length) params.contractTypes = form.contractTypes;
  if (form.availableForRelocation !== undefined) params.availableForRelocation = form.availableForRelocation;
  if (form.availabilityToStart !== undefined) params.availabilityToStart = form.availabilityToStart;
  if (form.skillIds.length) params.skillIds = form.skillIds;
  return params;
}

function hasAnyFilter(applied: AppliedFilters): boolean {
  return (
    (applied.fullName?.trim()?.length ?? 0) > 0 ||
    (applied.addressCity?.trim()?.length ?? 0) > 0 ||
    (applied.addressState?.trim()?.length ?? 0) > 0 ||
    (applied.maxSalaryBudget != null && !Number.isNaN(applied.maxSalaryBudget)) ||
    (applied.workModels?.length ?? 0) > 0 ||
    (applied.contractTypes?.length ?? 0) > 0 ||
    applied.availableForRelocation !== undefined ||
    applied.availabilityToStart !== undefined ||
    (applied.skillIds?.length ?? 0) > 0
  );
}

export default function CompanyStudentsPage() {
  const router = useRouter();

  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({});
  const [fullName, setFullName] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressState, setAddressState] = useState("");
  const [maxSalaryBudget, setMaxSalaryBudget] = useState<string>("");
  const [workModels, setWorkModels] = useState<string[]>([]);
  const [contractTypes, setContractTypes] = useState<string[]>([]);
  const [availableForRelocation, setAvailableForRelocation] = useState<boolean | undefined>(undefined);
  const [availabilityToStart, setAvailabilityToStart] = useState<boolean | undefined>(undefined);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const { data: skillsResponse, error: skillsError, isPending: skillsLoading } = useQuery({
    queryKey: ["skills", "list"],
    queryFn: () => skillService.findMany({ limit: 100 }),
  });
  const allSkills: SkillRecord[] = skillsResponse?.records ?? [];
  const hardSkills = useMemo(() => allSkills.filter((s) => s.type === "hard"), [allSkills]);
  const softSkills = useMemo(() => allSkills.filter((s) => s.type === "soft"), [allSkills]);

  const queryParams: FindManyStudentsParams = useMemo(() => ({
    limit: PER_PAGE,
    offset: (page - 1) * PER_PAGE,
    ...appliedFilters,
  }), [page, appliedFilters]);

  function applyFilters() {
    setAppliedFilters(
      buildParamsFromForm({
        fullName,
        addressCity,
        addressState,
        maxSalaryBudget,
        workModels,
        contractTypes,
        availableForRelocation,
        availabilityToStart,
        skillIds,
      })
    );
    setPage(1);
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ["students", "list", queryParams],
    queryFn: () => studentService.findMany(queryParams),
  });

  const records = data?.records ?? [];

  useEffect(() => {
    if (error) {
      toast.error(getApiErrorMessage(error));
    }
  }, [error]);

  useEffect(() => {
    if (skillsError) {
      toast.error(getApiErrorMessage(skillsError));
    }
  }, [skillsError]);

  const hasActiveFilters = hasAnyFilter(appliedFilters);

  function clearFilters() {
    setPage(1);
    setAppliedFilters({});
    setFullName("");
    setAddressCity("");
    setAddressState("");
    setMaxSalaryBudget("");
    setWorkModels([]);
    setContractTypes([]);
    setAvailableForRelocation(undefined);
    setAvailabilityToStart(undefined);
    setSkillIds([]);
  }

  function toggleWorkModel(value: string) {
    setWorkModels((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function toggleContractType(value: string) {
    setContractTypes((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function toggleSkill(id: string) {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div className="p-2 bg-primary/10 rounded-lg shrink-0">
          <Users className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">Estudantes</h1>
      </div>
      <FilterSection
        formId="company-students-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
        className="mb-6"
        gridClassName="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block" htmlFor="filter-fullName">Nome</label>
            <Input
              id="filter-fullName"
              placeholder="Buscar por nome"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block" htmlFor="filter-addressCity">Cidade</label>
            <Input
              id="filter-addressCity"
              placeholder="Ex.: São Paulo"
              value={addressCity ?? ""}
              onChange={(e) => setAddressCity(e.target.value.trim())}
              maxLength={100}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block" htmlFor="filter-addressState">Estado (UF)</label>
            <select
              id="filter-addressState"
              value={addressState ?? ""}
              onChange={(e) => setAddressState(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              aria-label="Estado (UF)"
            >
              <option value="">Todos</option>
              {UF_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block" htmlFor="filter-maxSalaryBudget">
              Orçamento máx. salarial (R$)
            </label>
            <Input
              id="filter-maxSalaryBudget"
              type="number"
              min={0}
              step={100}
              placeholder="Ex.: 5000"
              value={maxSalaryBudget}
              onChange={(e) => setMaxSalaryBudget(e.target.value)}
              className="w-full"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-foreground">Modelo de trabalho</span>
          <div className="flex flex-wrap gap-3">
            {WORK_MODEL_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={workModels.includes(opt.value)}
                  onChange={() => toggleWorkModel(opt.value)}
                  className="h-4 w-4 rounded border-input"
                />
                <span className="text-sm text-muted-foreground">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-foreground">Tipo de contrato</span>
          <div className="flex flex-wrap gap-3">
            {CONTRACT_TYPE_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={contractTypes.includes(opt.value)}
                  onChange={() => toggleContractType(opt.value)}
                  className="h-4 w-4 rounded border-input"
                />
                <span className="text-sm text-muted-foreground">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availableForRelocation === true}
              onChange={(e) =>
                setAvailableForRelocation(e.target.checked ? true : undefined)
              }
              className="h-4 w-4 rounded border-input"
            />
            <span className="text-sm font-medium text-foreground">
              Disponível para realocação
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availabilityToStart === true}
              onChange={(e) =>
                setAvailabilityToStart(e.target.checked ? true : undefined)
              }
              className="h-4 w-4 rounded border-input"
            />
            <span className="text-sm font-medium text-foreground">
              Disponível para iniciar
            </span>
          </label>
        </div>

        <div className="space-y-4">
          <span className="text-sm font-medium text-foreground block">Habilidades</span>
          <p className="text-xs text-muted-foreground">
            Candidatos que possuem ao menos uma das habilidades selecionadas
          </p>
          {skillsError ? (
            <span className="text-sm text-muted-foreground">Erro ao carregar habilidades</span>
          ) : skillsLoading ? (
            <span className="text-sm text-muted-foreground">Carregando…</span>
          ) : allSkills.length === 0 ? (
            <span className="text-sm text-muted-foreground">Nenhuma habilidade cadastrada.</span>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Hard skills
                </span>
                <div className="max-h-35 overflow-y-auto rounded-md border border-input p-2 flex flex-wrap gap-2">
                  {hardSkills.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Nenhuma</span>
                  ) : (
                    hardSkills.map((skill) => (
                      <label
                        key={skill.id}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-sm cursor-pointer transition-colors",
                          skillIds.includes(skill.id)
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted hover:bg-muted/80 text-muted-foreground"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={skillIds.includes(skill.id)}
                          onChange={() => toggleSkill(skill.id)}
                          className="sr-only"
                        />
                        {skill.name}
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Soft skills
                </span>
                <div className="max-h-35 overflow-y-auto rounded-md border border-input p-2 flex flex-wrap gap-2">
                  {softSkills.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Nenhuma</span>
                  ) : (
                    softSkills.map((skill) => (
                      <label
                        key={skill.id}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-sm cursor-pointer transition-colors",
                          skillIds.includes(skill.id)
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted hover:bg-muted/80 text-muted-foreground"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={skillIds.includes(skill.id)}
                          onChange={() => toggleSkill(skill.id)}
                          className="sr-only"
                        />
                        {skill.name}
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </FilterSection>
      
      <p className="text-sm text-muted-foreground mb-4 sm:mb-6">Clique em uma linha para ver o perfil completo do candidato.</p>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 min-h-[200px]">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : records.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-muted-foreground text-sm">
              {hasActiveFilters
                ? "Nenhum estudante encontrado com os filtros aplicados."
                : "Nenhum estudante encontrado."}
            </div>
          ) : (
            <>
              <div className="md:hidden divide-y divide-border">
                {records.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => router.push(`/company/students/${student.id}`)}
                    className="w-full text-left p-4 space-y-2 hover:bg-muted/30 active:bg-muted/50 transition-colors min-h-[44px]"
                  >
                    <p className="font-medium text-foreground">{student.fullName}</p>
                    <p className="text-sm text-muted-foreground">{locationText(student)}</p>
                    {(student.headline ?? "").trim() && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{student.headline}</p>
                    )}
                    <p className="text-xs text-muted-foreground line-clamp-1">{educationSummary(student)}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{skillsSummary(student)}</p>
                  </button>
                ))}
              </div>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left font-medium p-3">Nome</th>
                      <th className="text-left font-medium p-3">Cidade / UF</th>
                      <th className="text-left font-medium p-3">Headline</th>
                      <th className="text-left font-medium p-3">Formação</th>
                      <th className="text-left font-medium p-3">Skills</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((student) => (
                      <tr
                        key={student.id}
                        onClick={() => router.push(`/company/students/${student.id}`)}
                        className="border-b border-border last:border-0 cursor-pointer hover:bg-muted/30 transition-colors"
                      >
                        <td className="p-3 font-medium text-foreground">{student.fullName}</td>
                        <td className="p-3 text-muted-foreground">{locationText(student)}</td>
                        <td className="p-3 text-muted-foreground max-w-[200px] truncate" title={student.headline ?? undefined}>
                          {student.headline ?? "—"}
                        </td>
                        <td className="p-3 text-muted-foreground max-w-[220px] truncate" title={educationSummary(student)}>
                          {educationSummary(student)}
                        </td>
                        <td className="p-3 text-muted-foreground max-w-[180px] truncate" title={skillsSummary(student)}>
                          {skillsSummary(student)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {data?.meta && data.meta.total > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Exibindo {(data.meta.offset + 1)}–{data.meta.offset + records.length} de {data.meta.total} estudantes.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground px-2">
              Página {data.meta.page} de {data.meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= data.meta.totalPages || isLoading}
              className="gap-1"
            >
              Próxima
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
