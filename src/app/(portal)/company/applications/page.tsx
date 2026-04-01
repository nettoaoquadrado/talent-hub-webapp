"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  jobApplicationService,
  type JobApplicationRecord,
  type JobApplicationStatusValue,
  JOB_APPLICATION_STATUS,
} from "@/services/job-application-service";
import { companyService } from "@/services/company-service";
import { jobOpeningService } from "@/services/job-opening-service";
import {
  FileCheck,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FilterSection } from "@/components/listing/filter-section";

const STATUS_LABEL: Record<JobApplicationStatusValue, string> = {
  [JOB_APPLICATION_STATUS.APPLIED]: "Candidatura enviada",
  [JOB_APPLICATION_STATUS.REVIEWING]: "Em análise",
  [JOB_APPLICATION_STATUS.INTERVIEWING]: "Em entrevista",
  [JOB_APPLICATION_STATUS.OFFER_SENT]: "Proposta enviada",
  [JOB_APPLICATION_STATUS.HIRED]: "Contratado",
  [JOB_APPLICATION_STATUS.REJECTED]: "Não selecionado",
  [JOB_APPLICATION_STATUS.WITHDRAWN]: "Desistência",
  [JOB_APPLICATION_STATUS.EXPIRED]: "Vaga encerrada",
};

const STATUS_IN_PROGRESS: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.APPLIED,
  JOB_APPLICATION_STATUS.REVIEWING,
  JOB_APPLICATION_STATUS.INTERVIEWING,
  JOB_APPLICATION_STATUS.OFFER_SENT,
];

const STATUS_CLOSED: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.HIRED,
  JOB_APPLICATION_STATUS.REJECTED,
  JOB_APPLICATION_STATUS.WITHDRAWN,
  JOB_APPLICATION_STATUS.EXPIRED,
];

const SORT_OPTIONS = [
  { sortBy: "finalScore" as const, sortOrder: "DESC" as const, label: "Melhor fit primeiro" },
  { sortBy: "createdAt" as const, sortOrder: "DESC" as const, label: "Mais recentes" },
  { sortBy: "createdAt" as const, sortOrder: "ASC" as const, label: "Mais antigas" },
  { sortBy: "updatedAt" as const, sortOrder: "DESC" as const, label: "Atualizadas recentemente" },
  { sortBy: "updatedAt" as const, sortOrder: "ASC" as const, label: "Atualizadas há mais tempo" },
];

const PER_PAGE = 10;

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function studentName(app: JobApplicationRecord): string {
  return app.student?.fullName ?? "—";
}

export default function CompanyApplicationsPage() {
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [filterJobId, setFilterJobId] = useState("");
  const [filterStatus, setFilterStatus] = useState<JobApplicationStatusValue | "">("");
  const [appliedJobId, setAppliedJobId] = useState("");
  const [appliedStatus, setAppliedStatus] = useState<JobApplicationStatusValue | "">("");
  const [filterSort, setFilterSort] = useState("finalScore:DESC");

  const { data: company } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const { data: jobsData } = useQuery({
    queryKey: ["job-openings", "company", company?.id, "list"],
    queryFn: () =>
      jobOpeningService.findMany({
        companyId: company?.id,
        limit: 100,
        offset: 0,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
    enabled: !!company?.id,
  });

  const jobOptions = jobsData?.records ?? [];

  const queryParams = useMemo(() => {
    const [sortBy, sortOrder] = filterSort.split(":");
    return {
      jobId: appliedJobId || undefined,
      status: appliedStatus || undefined,
      limit: PER_PAGE,
      offset: (page - 1) * PER_PAGE,
      sortBy: (["createdAt", "updatedAt", "finalScore"].includes(sortBy ?? "") ? sortBy : "finalScore") as "createdAt" | "updatedAt" | "finalScore",
      sortOrder: (sortOrder === "ASC" ? "ASC" : "DESC") as "ASC" | "DESC",
    };
  }, [page, appliedJobId, appliedStatus, filterSort]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["job-applications", "company", queryParams],
    queryFn: () => jobApplicationService.findMany(queryParams),
  });

  const records = data?.records ?? [];
  const meta = data?.meta;

  function applyFilters() {
    setAppliedJobId(filterJobId);
    setAppliedStatus(filterStatus);
    setPage(1);
  }

  function clearFilters() {
    setFilterJobId("");
    setFilterStatus("");
    setAppliedJobId("");
    setAppliedStatus("");
    setPage(1);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 mb-4 sm:mb-6">
        <div className="p-2 bg-primary/10 rounded-lg">
          <FileCheck className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Candidaturas</h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe as candidaturas recebidas nas suas vagas. O score de fit pode ser calculado no detalhe de cada candidatura.
          </p>
        </div>
      </div>

      <FilterSection
        formId="company-applications-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
        className="mb-6"
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-jobId">Vaga</label>
          <select
            id="filter-jobId"
            value={filterJobId}
            onChange={(e) => setFilterJobId(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Vaga"
          >
            <option value="">Todas as vagas</option>
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => setFilterStatus((e.target.value || "") as JobApplicationStatusValue | "")}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Status"
          >
            <option value="">Todos</option>
            <optgroup label="Em andamento">
              {STATUS_IN_PROGRESS.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </optgroup>
            <optgroup label="Encerradas">
              {STATUS_CLOSED.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-sort">Ordenar por</label>
          <select
            id="filter-sort"
            value={filterSort}
            onChange={(e) => {
              setFilterSort(e.target.value);
              setPage(1);
            }}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Ordenar por"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={`${opt.sortBy}:${opt.sortOrder}`} value={`${opt.sortBy}:${opt.sortOrder}`}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </FilterSection>

      {error && (
        <p className="text-destructive text-sm mb-4">
          Não foi possível carregar as candidaturas.
        </p>
      )}

      <Card>
        <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 min-h-[200px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : records.length === 0 ? (
          <div className="p-6 sm:p-8 text-center text-muted-foreground text-sm">
            {!!appliedJobId || !!appliedStatus
              ? "Nenhuma candidatura encontrada com os filtros aplicados."
              : "Nenhuma candidatura recebida ainda."}
          </div>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="md:hidden divide-y divide-border">
              {records.map((app) => (
                <Link
                  key={app.id}
                  href={`/company/applications/${app.id}`}
                  className="block p-4 hover:bg-muted/30 active:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">
                        {app.jobOpening?.title ?? "—"}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {studentName(app)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                      {app.isAutoApply && (
                        <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                          Automática
                        </span>
                      )}
                      {app.finalScore != null && (
                        <span
                          className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                          style={{
                            backgroundColor:
                              app.finalScore >= 70
                                ? "hsl(var(--chart-2) / 0.2)"
                                : app.finalScore >= 50
                                  ? "hsl(var(--chart-3) / 0.2)"
                                  : "hsl(var(--muted))",
                            color:
                              app.finalScore >= 70
                                ? "hsl(var(--chart-2))"
                                : app.finalScore >= 50
                                  ? "hsl(var(--chart-3))"
                                  : "hsl(var(--muted-foreground))",
                          }}
                        >
                          {app.finalScore}
                        </span>
                      )}
                      <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {STATUS_LABEL[app.status]}
                      </span>
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(app.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
            {/* Desktop: table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left font-medium p-3">Vaga</th>
                    <th className="text-left font-medium p-3">Candidato</th>
                    <th className="text-left font-medium p-3">Fit</th>
                    <th className="text-left font-medium p-3">Status</th>
                    <th className="text-left font-medium p-3">Tipo</th>
                    <th className="text-left font-medium p-3">Data</th>
                    <th className="text-right font-medium p-3">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((app) => (
                    <tr
                      key={app.id}
                      className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-3">
                        <Link
                          href={`/company/jobs/${app.jobId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {app.jobOpening?.title ?? "—"}
                        </Link>
                      </td>
                      <td className="p-3">
                        <Link
                          href={`/company/students/${app.studentId}`}
                          className="text-foreground hover:underline"
                        >
                          {studentName(app)}
                        </Link>
                      </td>
                      <td className="p-3">
                        {app.finalScore != null ? (
                          <span
                            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                            title="Score de fit (0–100)"
                            style={{
                              backgroundColor:
                                app.finalScore >= 70
                                  ? "hsl(var(--chart-2) / 0.2)"
                                  : app.finalScore >= 50
                                    ? "hsl(var(--chart-3) / 0.2)"
                                    : "hsl(var(--muted))",
                              color:
                                app.finalScore >= 70
                                  ? "hsl(var(--chart-2))"
                                  : app.finalScore >= 50
                                    ? "hsl(var(--chart-3))"
                                    : "hsl(var(--muted-foreground))",
                            }}
                          >
                            {app.finalScore}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                          title={STATUS_LABEL[app.status]}
                        >
                          {STATUS_LABEL[app.status]}
                        </span>
                      </td>
                      <td className="p-3">
                        {app.isAutoApply ? (
                          <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary" title="Candidatura criada automaticamente pelo sistema">
                            Automática
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">Manual</span>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {formatDate(app.createdAt)}
                      </td>
                      <td className="p-3 text-right">
                        <Button variant="ghost" size="icon" asChild title="Ver detalhes">
                          <Link href={`/company/applications/${app.id}`}>
                            <Eye className="size-4" />
                            <span className="sr-only">Ver detalhes</span>
                          </Link>
                        </Button>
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

      {meta && meta.total > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Exibindo {meta.offset + 1}–{meta.offset + records.length} de {meta.total} candidaturas.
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
              Página {meta.page} de {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= meta.totalPages || isLoading}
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
