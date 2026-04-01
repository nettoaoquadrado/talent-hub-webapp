"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Briefcase,
  Loader2,
  Pencil,
  Plus,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { companyService } from "@/services/company-service";
import { jobOpeningService } from "@/services/job-opening-service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { FilterSection } from "@/components/listing/filter-section";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  JOB_OPENING_STATUS_OPTIONS,
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  SENIORITY_OPTIONS,
  UF_OPTIONS,
} from "@/lib/student-form-options";
import { cn } from "@/lib/utils";
import type { FindManyJobOpeningsParams } from "@/services/job-opening-service";

type AppliedFilters = Pick<
  FindManyJobOpeningsParams,
  "title" | "status" | "workModel" | "contractType" | "seniority" | "addressCity" | "addressState" | "sortBy" | "sortOrder"
>;

function statusLabel(value: string): string {
  return JOB_OPENING_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function workModelLabel(value: string): string {
  return WORK_MODEL_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function contractTypeLabel(value: string): string {
  return CONTRACT_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const SORT_OPTIONS = [
  { sortBy: "createdAt" as const, sortOrder: "DESC" as const, label: "Mais recentes" },
  { sortBy: "createdAt" as const, sortOrder: "ASC" as const, label: "Mais antigas" },
  { sortBy: "title" as const, sortOrder: "ASC" as const, label: "Título (A–Z)" },
  { sortBy: "title" as const, sortOrder: "DESC" as const, label: "Título (Z–A)" },
  { sortBy: "salary" as const, sortOrder: "DESC" as const, label: "Maior salário" },
  { sortBy: "salary" as const, sortOrder: "ASC" as const, label: "Menor salário" },
];

const PER_PAGE = 10;

export default function CompanyJobsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({});
  const [filterTitle, setFilterTitle] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterWorkModel, setFilterWorkModel] = useState("");
  const [filterContractType, setFilterContractType] = useState("");
  const [filterSeniority, setFilterSeniority] = useState("");
  const [filterSort, setFilterSort] = useState("createdAt:DESC");
  const [filterCity, setFilterCity] = useState("");
  const [filterState, setFilterState] = useState("");

  const { data: company } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const queryParams = useMemo((): FindManyJobOpeningsParams => {
    const [sortBy, sortOrder] = filterSort.split(":");
    const validSortBy: FindManyJobOpeningsParams["sortBy"] =
      ["createdAt", "updatedAt", "title", "salary"].includes(sortBy ?? "")
        ? (sortBy as FindManyJobOpeningsParams["sortBy"])
        : "createdAt";
    const validSortOrder: "ASC" | "DESC" = sortOrder === "ASC" ? "ASC" : "DESC";
    return {
      companyId: company?.id,
      ...appliedFilters,
      sortBy: validSortBy,
      sortOrder: validSortOrder,
      limit: PER_PAGE,
      offset: (page - 1) * PER_PAGE,
    };
  }, [company?.id, appliedFilters, filterSort, page]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["job-openings", "company", company?.id, queryParams],
    queryFn: () => jobOpeningService.findMany(queryParams),
    enabled: !!company?.id,
  });

  function applyFilters() {
    setAppliedFilters({
      title: filterTitle.trim() || undefined,
      status: filterStatus || undefined,
      workModel: filterWorkModel || undefined,
      contractType: filterContractType || undefined,
      seniority: filterSeniority || undefined,
      addressCity: filterCity.trim() || undefined,
      addressState: filterState.trim() || undefined,
    });
    setPage(1);
  }

  function clearFilters() {
    setFilterTitle("");
    setFilterStatus("");
    setFilterWorkModel("");
    setFilterContractType("");
    setFilterSeniority("");
    setFilterCity("");
    setFilterState("");
    setAppliedFilters({});
    setPage(1);
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobOpeningService.deleteById(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-openings"] });
      setDeleteId(null);
      toast.success("Vaga excluída.");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const records = data?.records ?? [];

  useEffect(() => {
    if (error) toast.error(getApiErrorMessage(error));
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-primary/10 rounded-lg shrink-0">
            <Briefcase className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">Vagas</h1>
            <p className="text-sm text-muted-foreground">
              Gerencie as vagas publicadas pela sua empresa.
            </p>
          </div>
        </div>
        <Button asChild className="gap-2 shrink-0 w-full sm:w-auto min-h-[44px] sm:min-h-0">
          <Link href="/company/jobs/new">
            <Plus className="h-4 w-4" />
            Criar vaga
          </Link>
        </Button>
      </div>

      {/* Filtros */}
      <FilterSection
        formId="company-jobs-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
        className="mb-6"
        gridClassName="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-title">Título</label>
          <Input
            id="filter-title"
            placeholder="Buscar por título..."
            value={filterTitle}
            onChange={(e) => setFilterTitle(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Status da vaga"
          >
            <option value="">Todos</option>
            {JOB_OPENING_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-workModel">Modelo de trabalho</label>
          <select
            id="filter-workModel"
            value={filterWorkModel}
            onChange={(e) => setFilterWorkModel(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Modelo de trabalho"
          >
            <option value="">Todos</option>
            {WORK_MODEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-contractType">Tipo de contrato</label>
          <select
            id="filter-contractType"
            value={filterContractType}
            onChange={(e) => setFilterContractType(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Tipo de contrato"
          >
            <option value="">Todos</option>
            {CONTRACT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-seniority">Senioridade</label>
          <select
            id="filter-seniority"
            value={filterSeniority}
            onChange={(e) => setFilterSeniority(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Senioridade"
          >
            <option value="">Todas</option>
            {SENIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-city">Cidade</label>
          <Input
            id="filter-city"
            placeholder="Buscar por cidade..."
            value={filterCity}
            onChange={(e) => setFilterCity(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-state">Estado (UF)</label>
          <select
            id="filter-state"
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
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
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-sort">Ordenar por</label>
          <select
            id="filter-sort"
            value={filterSort}
            onChange={(e) => setFilterSort(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Ordenar por"
          >
            {SORT_OPTIONS.map((opt) => (
              <option
                key={`${opt.sortBy}:${opt.sortOrder}`}
                value={`${opt.sortBy}:${opt.sortOrder}`}
              >
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </FilterSection>

      {/* Listagem */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : records.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-muted-foreground text-sm">
              Nenhuma vaga encontrada.
            </div>
          ) : (
            <>
              {/* Mobile: cards */}
              <div className="md:hidden divide-y divide-border">
                {records.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 space-y-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground line-clamp-2" title={job.title}>
                        {job.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-muted-foreground">
                        <span>{statusLabel(job.status)}</span>
                        <span>{job.workModel ? workModelLabel(job.workModel) : "—"}</span>
                        <span>{job.contractType ? contractTypeLabel(job.contractType) : "—"}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {job.applicationCount != null ? job.applicationCount : 0} candidaturas · {formatDate(job.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] min-w-[44px] sm:min-w-0"
                        onClick={() => router.push(`/company/jobs/${job.id}`)}
                        title="Ver vaga"
                      >
                        <Eye className="h-4 w-4 sm:mr-1.5" />
                        <span className="hidden sm:inline">Ver</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] min-w-[44px] sm:min-w-0"
                        onClick={() => router.push(`/company/jobs/${job.id}/edit`)}
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4 sm:mr-1.5" />
                        <span className="hidden sm:inline">Editar</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] min-w-[44px] sm:min-w-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteId(job.id)}
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4 sm:mr-1.5" />
                        <span className="hidden sm:inline">Excluir</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left font-medium p-3">Título</th>
                      <th className="text-left font-medium p-3">Status</th>
                      <th className="text-left font-medium p-3">Modelo</th>
                      <th className="text-left font-medium p-3">Contrato</th>
                      <th className="text-left font-medium p-3">Candidaturas</th>
                      <th className="text-left font-medium p-3">Criada em</th>
                      <th className="text-right font-medium p-3">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((job) => (
                      <tr
                        key={job.id}
                        className={cn(
                          "border-b border-border transition-colors",
                          "hover:bg-muted/30"
                        )}
                      >
                        <td className="p-3 font-medium text-foreground max-w-[200px] truncate" title={job.title}>
                          {job.title}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {statusLabel(job.status)}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {job.workModel ? workModelLabel(job.workModel) : "—"}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {job.contractType ? contractTypeLabel(job.contractType) : "—"}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {job.applicationCount != null ? String(job.applicationCount) : "0"}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {formatDate(job.createdAt)}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => router.push(`/company/jobs/${job.id}`)}
                              title="Ver vaga"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => router.push(`/company/jobs/${job.id}/edit`)}
                              title="Editar vaga"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(job.id)}
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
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
            Exibindo {(data.meta.offset ?? 0) + 1}–{(data.meta.offset ?? 0) + records.length} de {data.meta.total} vagas.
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

      {/* Confirmar exclusão */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pb-4">
            <DialogTitle>Excluir vaga?</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Esta ação não pode ser desfeita. A vaga será removida permanentemente.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
