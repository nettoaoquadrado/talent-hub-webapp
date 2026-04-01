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
  UF_OPTIONS,
} from "@/lib/student-form-options";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterSection } from "@/components/listing/filter-section";
import { Building2, MapPin, Briefcase } from "lucide-react";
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
  const loc = job.addressCity;
  if (!loc) return "—";
  const parts = [loc, job.addressState].filter(Boolean);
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
    addressCity: "",
    addressState: "",
    workModel: "",
    contractType: "",
    benefits: [] as string[],
  });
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
      addressCity: filterForm.addressCity.trim() || undefined,
      addressState: filterForm.addressState || undefined,
    }));
  }, [filterForm]);

  const clearFilters = useCallback(() => {
    setFilterForm({
      companyTradeName: "",
      title: "",
      addressCity: "",
      addressState: "",
      workModel: "",
      contractType: "",
      benefits: [],
    });
    setFilters(defaultFilters);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["job-openings", "list", filters],
    queryFn: () => jobOpeningService.findMany(filters),
  });

  const toggleBenefit = (value: string) => {
    setFilterForm((prev) => ({
      ...prev,
      benefits: prev.benefits.includes(value)
        ? prev.benefits.filter((b) => b !== value)
        : [...prev.benefits, value],
    }));
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Vagas</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Busque vagas por empresa, localidade, modelo de trabalho e benefícios.
        </p>
      </div>

      <FilterSection
        formId="student-jobs-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
      >
        <div className="space-y-2">
          <Label htmlFor="filter-companyTradeName">Empresa</Label>
          <Input
            id="filter-companyTradeName"
            placeholder="Nome da empresa"
            value={filterForm.companyTradeName}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, companyTradeName: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-title">Título ou descrição</Label>
          <Input
            id="filter-title"
            placeholder="Ex.: Desenvolvedor"
            value={filterForm.title}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, title: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-addressCity">Cidade</Label>
          <Input
            id="filter-addressCity"
            placeholder="Ex.: São Paulo"
            value={filterForm.addressCity}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, addressCity: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-addressState">Estado (UF)</Label>
          <select
            id="filter-addressState"
            value={filterForm.addressState}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, addressState: e.target.value }))
            }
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
        <div className="space-y-2">
          <Label htmlFor="filter-workModel">Modelo de trabalho</Label>
          <select
            id="filter-workModel"
            value={filterForm.workModel}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, workModel: e.target.value }))
            }
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Modelo de trabalho"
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
          <Label htmlFor="filter-contractType">Tipo de vaga</Label>
          <select
            id="filter-contractType"
            value={filterForm.contractType}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, contractType: e.target.value }))
            }
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Tipo de vaga"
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
          <span className="text-sm font-medium text-foreground block">Benefícios</span>
          <div className="max-h-35 overflow-y-auto rounded-md border border-input p-2 flex flex-wrap gap-2">
            {BENEFIT_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-sm cursor-pointer transition-colors",
                  filterForm.benefits.includes(opt.value)
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted/80 text-muted-foreground"
                )}
              >
                <input
                  type="checkbox"
                  checked={filterForm.benefits.includes(opt.value)}
                  onChange={() => toggleBenefit(opt.value)}
                  className="sr-only"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      </FilterSection>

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
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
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
