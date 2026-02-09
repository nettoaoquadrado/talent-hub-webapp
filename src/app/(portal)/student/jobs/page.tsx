"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import Link from "next/link";
import {
  jobOpeningService,
  type JobOpeningRecord,
  type FindManyJobOpeningsParams,
} from "@/services/job-opening-service";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  BENEFIT_OPTIONS,
} from "@/lib/student-form-options";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Search, Building2, MapPin, Briefcase, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

const defaultFilters: FindManyJobOpeningsParams = {
  status: "open",
  sortBy: "createdAt",
  sortOrder: "DESC",
  limit: 20,
  offset: 0,
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function locationLabel(job: JobOpeningRecord): string {
  const loc = job.location;
  if (!loc) return "—";
  if (loc.remote) return "Remoto";
  const parts = [loc.city, loc.state].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function salaryLabel(job: JobOpeningRecord): string {
  if (job.salaryMin != null && job.salaryMax != null) {
    return `R$ ${Number(job.salaryMin).toLocaleString("pt-BR")} - R$ ${Number(job.salaryMax).toLocaleString("pt-BR")}`;
  }
  if (job.salary != null) {
    return `R$ ${Number(job.salary).toLocaleString("pt-BR")}`;
  }
  return "A combinar";
}

export default function StudentJobsPage() {
  const [filters, setFilters] = useState<FindManyJobOpeningsParams>(defaultFilters);
  const [filterForm, setFilterForm] = useState({
    companyTradeName: "",
    title: "",
    location: "",
    workModel: "",
    contractType: "",
    benefits: [] as string[],
  });
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [benefitSearch, setBenefitSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(true);

  const applyFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      ...defaultFilters,
      companyTradeName: filterForm.companyTradeName.trim() || undefined,
      title: filterForm.title.trim() || undefined,
      workModel: filterForm.workModel || undefined,
      contractType: filterForm.contractType || undefined,
      benefits: filterForm.benefits.length ? filterForm.benefits : undefined,
      location: filterForm.location.trim() || undefined,
    }));
  }, [filterForm]);

  const { data, isLoading } = useQuery({
    queryKey: ["job-openings", "list", filters],
    queryFn: () => jobOpeningService.findMany(filters),
  });

  const filteredBenefitOptions = BENEFIT_OPTIONS.filter(
    (o) =>
      !benefitSearch.trim() ||
      o.label.toLowerCase().includes(benefitSearch.trim().toLowerCase())
  );

  const toggleBenefit = (value: string) => {
    setFilterForm((prev) => ({
      ...prev,
      benefits: prev.benefits.includes(value)
        ? prev.benefits.filter((b) => b !== value)
        : [...prev.benefits, value],
    }));
  };

  const removeBenefit = (value: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFilterForm((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((b) => b !== value),
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Vagas</h1>
        <p className="text-muted-foreground">
          Busque vagas por empresa, localidade, modelo de trabalho e benefícios.
        </p>
      </div>

      <Card>
        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b">
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 text-left outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background rounded-md -ml-1 pl-1"
              >
                <ChevronDown
                  className={cn("h-4 w-4 shrink-0 transition-transform", filtersOpen && "rotate-180")}
                />
                <CardTitle className="text-lg">Filtros</CardTitle>
              </button>
            </CollapsibleTrigger>
            <CardAction className="col-start-2 row-span-2 row-start-1 self-center">
              <Button onClick={applyFilters} className="gap-2">
                <Search className="h-4 w-4" />
                Buscar
              </Button>
            </CardAction>
          </CardHeader>
          <CollapsibleContent>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label>Empresa</Label>
              <Input
                placeholder="Nome da empresa"
                value={filterForm.companyTradeName}
                onChange={(e) =>
                  setFilterForm((prev) => ({ ...prev, companyTradeName: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Título ou descrição</Label>
              <Input
                placeholder="Ex.: Desenvolvedor"
                value={filterForm.title}
                onChange={(e) =>
                  setFilterForm((prev) => ({ ...prev, title: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Localidade</Label>
              <Input
                placeholder="Cidade ou estado"
                value={filterForm.location}
                onChange={(e) =>
                  setFilterForm((prev) => ({ ...prev, location: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Modelo de trabalho</Label>
              <select
                value={filterForm.workModel}
                onChange={(e) =>
                  setFilterForm((prev) => ({ ...prev, workModel: e.target.value }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="">Todos</option>
                {WORK_MODEL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Tipo de vaga</Label>
              <select
                value={filterForm.contractType}
                onChange={(e) =>
                  setFilterForm((prev) => ({ ...prev, contractType: e.target.value }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="">Todos</option>
                {CONTRACT_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Benefícios</Label>
              <Popover open={benefitsOpen} onOpenChange={setBenefitsOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "flex h-auto min-h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs",
                      "hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    )}
                  >
                    <span className="flex flex-1 flex-wrap items-center gap-1.5 text-left">
                      {filterForm.benefits.length === 0 ? (
                        <span className="text-muted-foreground">
                          Selecione benefícios
                        </span>
                      ) : (
                        filterForm.benefits.map((value) => {
                          const opt = BENEFIT_OPTIONS.find((o) => o.value === value);
                          return opt ? (
                            <span
                              key={opt.value}
                              className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-xs"
                            >
                              {opt.label}
                              <button
                                type="button"
                                onClick={(e) => removeBenefit(opt.value, e)}
                                className="rounded p-0.5 hover:bg-muted-foreground/20"
                                aria-label={`Remover ${opt.label}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ) : null;
                        })
                      )}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[var(--radix-popover-trigger-width)] max-h-64 p-0"
                  onOpenAutoFocus={(e) => e.preventDefault()}
                >
                  <Input
                    placeholder="Buscar benefício..."
                    value={benefitSearch}
                    onChange={(e) => setBenefitSearch(e.target.value)}
                    className="m-2 h-8 border-0 border-b bg-transparent shadow-none focus-visible:ring-0"
                  />
                  <ul className="max-h-48 overflow-y-auto p-2">
                    {filteredBenefitOptions.length === 0 ? (
                      <li className="py-2 text-center text-sm text-muted-foreground">
                        Nenhum benefício encontrado.
                      </li>
                    ) : (
                      filteredBenefitOptions.map((opt) => (
                        <li key={opt.value}>
                          <button
                            type="button"
                            onClick={() => toggleBenefit(opt.value)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted",
                              filterForm.benefits.includes(opt.value) && "bg-muted/70"
                            )}
                          >
                            <span
                              className={cn(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded border text-xs",
                                filterForm.benefits.includes(opt.value)
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input"
                              )}
                            >
                              {filterForm.benefits.includes(opt.value) ? "✓" : ""}
                            </span>
                            {opt.label}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="mb-2 h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !data?.records.length ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma vaga encontrada. Ajuste os filtros e tente novamente.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.records.map((job) => (
            <Link key={job.id} href={`/student/jobs/${job.id}`}>
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="line-clamp-2 text-base">{job.title}</CardTitle>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {job.company?.tradeName ?? "Empresa"}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{locationLabel(job)}</span>
                  </div>
                  {(job.workModel || job.contractType) && (
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {[
                          job.workModel
                            ? WORK_MODEL_OPTIONS.find((o) => o.value === job.workModel)?.label
                            : null,
                          job.contractType
                            ? CONTRACT_TYPE_OPTIONS.find((o) => o.value === job.contractType)
                                ?.label
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                  <p className="pt-1 text-muted-foreground">{salaryLabel(job)}</p>
                  <p className="text-xs text-muted-foreground">
                    Publicada em {formatDate(job.createdAt)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {data?.meta && data.meta.totalPages > 1 && (
        <p className="text-center text-sm text-muted-foreground">
          Página {data.meta.page} de {data.meta.totalPages} ({data.meta.total} vagas)
        </p>
      )}
    </div>
  );
}
