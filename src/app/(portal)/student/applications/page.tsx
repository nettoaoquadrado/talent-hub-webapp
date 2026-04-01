"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useMemo } from "react";
import { getUserId } from "@/lib/auth-store";
import { studentService } from "@/services/student-service";
import {
  jobApplicationService,
  type JobApplicationRecord,
  type JobApplicationStatusValue,
  JOB_APPLICATION_STATUS,
} from "@/services/job-application-service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Eye, Info, Pencil, Undo2 } from "lucide-react";
import { FilterSection } from "@/components/listing/filter-section";

const STATUS_LABEL: Record<JobApplicationStatusValue, string> = {
  [JOB_APPLICATION_STATUS.APPLIED]: "Candidatura enviada",
  [JOB_APPLICATION_STATUS.REVIEWING]: "Em análise",
  [JOB_APPLICATION_STATUS.INTERVIEWING]: "Em entrevista",
  [JOB_APPLICATION_STATUS.OFFER_SENT]: "Proposta recebida",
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
  { sortBy: "createdAt" as const, sortOrder: "DESC" as const, label: "Mais recentes" },
  { sortBy: "createdAt" as const, sortOrder: "ASC" as const, label: "Mais antigas" },
  { sortBy: "updatedAt" as const, sortOrder: "DESC" as const, label: "Atualizadas recentemente" },
  { sortBy: "updatedAt" as const, sortOrder: "ASC" as const, label: "Atualizadas há mais tempo" },
];

/** Status conclusivos: não é possível desistir (apenas visualizar) */
const CANNOT_WITHDRAW_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.HIRED,
  JOB_APPLICATION_STATUS.REJECTED,
  JOB_APPLICATION_STATUS.WITHDRAWN,
  JOB_APPLICATION_STATUS.EXPIRED,
];

/** Status em que o estudante pode editar a carta de apresentação */
const CAN_EDIT_COVER_LETTER_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.APPLIED,
  JOB_APPLICATION_STATUS.REVIEWING,
];

const COVER_LETTER_MIN = 10;
const COVER_LETTER_MAX = 2000;

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function companyName(app: JobApplicationRecord): string {
  const company = app.jobOpening?.company;
  if (!company) return "—";
  return (
    (company as { tradeName?: string }).tradeName ??
    (company as { trade_name?: string }).trade_name ??
    "—"
  );
}

export default function StudentApplicationsPage() {
  const queryClient = useQueryClient();
  const userId = getUserId();
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [filterStatus, setFilterStatus] = useState<JobApplicationStatusValue | "">("");
  const [appliedStatus, setAppliedStatus] = useState<JobApplicationStatusValue | "">("");
  const [filterCompanyName, setFilterCompanyName] = useState("");
  const [appliedCompanyName, setAppliedCompanyName] = useState("");
  const [filterSort, setFilterSort] = useState("createdAt:DESC");
  const [confirmWithdraw, setConfirmWithdraw] = useState<JobApplicationRecord | null>(null);
  const [editCoverLetter, setEditCoverLetter] = useState<JobApplicationRecord | null>(null);
  const [editCoverLetterValue, setEditCoverLetterValue] = useState("");
  const [editCoverLetterError, setEditCoverLetterError] = useState<string | null>(null);

  const { data: student, isLoading: loadingStudent } = useQuery({
    queryKey: ["student", "applications", userId],
    queryFn: () => studentService.findMe(),
    enabled: !!userId,
  });

  const queryParams = useMemo(() => {
    const [sortBy, sortOrder] = filterSort.split(":");
    return {
      status: appliedStatus || undefined,
      companyTradeName: appliedCompanyName.trim() || undefined,
      limit: 100,
      offset: 0,
      sortBy: (["createdAt", "updatedAt"].includes(sortBy ?? "") ? sortBy : "createdAt") as "createdAt" | "updatedAt",
      sortOrder: (sortOrder === "ASC" ? "ASC" : "DESC") as "ASC" | "DESC",
    };
  }, [appliedStatus, appliedCompanyName, filterSort]);

  const { data: applicationsData, isLoading: loadingApplications } = useQuery({
    queryKey: ["job-applications", "list", student?.id, queryParams],
    queryFn: () => jobApplicationService.findMany(queryParams),
    enabled: !!student?.id,
  });

  const hasActiveFilters = !!appliedStatus || !!appliedCompanyName.trim();

  function applyFilters() {
    setAppliedStatus(filterStatus);
    setAppliedCompanyName(filterCompanyName);
  }

  function clearFilters() {
    setFilterStatus("");
    setAppliedStatus("");
    setFilterCompanyName("");
    setAppliedCompanyName("");
  }

  const withdrawMutation = useMutation({
    mutationFn: (id: string) =>
      jobApplicationService.updateStatus(id, {
        status: JOB_APPLICATION_STATUS.WITHDRAWN,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setConfirmWithdraw(null);
      toast.success("Você desistiu da candidatura.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const updateCoverLetterMutation = useMutation({
    mutationFn: ({ id, coverLetter }: { id: string; coverLetter: string }) =>
      jobApplicationService.updateCoverLetter(id, { coverLetter }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setEditCoverLetter(null);
      setEditCoverLetterValue("");
      setEditCoverLetterError(null);
      toast.success("Carta de apresentação atualizada.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  function openEditCoverLetter(app: JobApplicationRecord) {
    setEditCoverLetter(app);
    setEditCoverLetterValue(app.coverLetter ?? "");
    setEditCoverLetterError(null);
  }

  function validateCoverLetter(value: string): string | null {
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    if (trimmed.length < COVER_LETTER_MIN) return `Mínimo ${COVER_LETTER_MIN} caracteres`;
    if (trimmed.length > COVER_LETTER_MAX) return `Máximo ${COVER_LETTER_MAX} caracteres`;
    return null;
  }

  function handleSaveCoverLetter() {
    const trimmed = editCoverLetterValue.trim();
    const err = validateCoverLetter(editCoverLetterValue);
    setEditCoverLetterError(err ?? null);
    if (err || !editCoverLetter) return;
    if (trimmed.length < COVER_LETTER_MIN) {
      setEditCoverLetterError(`Mínimo ${COVER_LETTER_MIN} caracteres`);
      return;
    }
    updateCoverLetterMutation.mutate({
      id: editCoverLetter.id,
      coverLetter: trimmed,
    });
  }

  const applications = applicationsData?.records ?? [];
  const canWithdraw = (app: JobApplicationRecord) =>
    !CANNOT_WITHDRAW_STATUSES.includes(app.status);
  const canEditCoverLetter = (app: JobApplicationRecord) =>
    CAN_EDIT_COVER_LETTER_STATUSES.includes(app.status);

  const isLoading = loadingStudent || loadingApplications;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6 px-3 sm:px-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Candidaturas</h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe suas candidaturas e status.
        </p>
      </div>

      <FilterSection
        formId="student-applications-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-company">
            Empresa
          </label>
          <Input
            id="filter-company"
            placeholder="Nome da empresa"
            value={filterCompanyName}
            onChange={(e) => setFilterCompanyName(e.target.value)}
            className="w-full"
            aria-label="Nome da empresa"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus((e.target.value || "") as JobApplicationStatusValue | "")
            }
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
          <label className="text-sm font-medium text-foreground block" htmlFor="filter-sort">
            Ordenar por
          </label>
          <select
            id="filter-sort"
            value={filterSort}
            onChange={(e) => setFilterSort(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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

      <Card>
        <CardHeader>
          <CardTitle>Suas candidaturas</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <ApplicationsTableSkeleton />
          ) : applications.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">
              {hasActiveFilters
                ? "Nenhuma candidatura encontrada com os filtros aplicados."
                : (
                    <>
                      Você ainda não se candidatou a nenhuma vaga.{" "}
                      <Link href="/student/jobs" className="text-primary underline">
                        Ver vagas abertas
                      </Link>
                    </>
                  )}
            </p>
          ) : (
            <>
              {/* Mobile: cards */}
              <div className="md:hidden divide-y divide-border rounded-md border">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 space-y-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/student/applications/${app.id}`}
                        className="font-medium text-primary hover:underline line-clamp-2"
                      >
                        {app.jobOpening?.title ?? "—"}
                      </Link>
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {companyName(app)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {app.isAutoApply && (
                        <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                          Automática
                        </span>
                      )}
                      <span
                        className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                        title={STATUS_LABEL[app.status]}
                      >
                        {STATUS_LABEL[app.status]}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(app.createdAt)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button variant="outline" size="sm" asChild className="min-h-[44px] min-w-[44px] sm:min-w-0">
                        <Link href={`/student/applications/${app.id}`}>
                          <Eye className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline">Ver</span>
                        </Link>
                      </Button>
                      {canEditCoverLetter(app) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditCoverLetter(app)}
                          className="min-h-[44px] min-w-[44px] sm:min-w-0"
                          aria-label="Editar carta"
                        >
                          <Pencil className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline">Editar carta</span>
                        </Button>
                      )}
                      {canWithdraw(app) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmWithdraw(app)}
                          className="min-h-[44px] min-w-[44px] sm:min-w-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                          aria-label="Desistir"
                        >
                          <Undo2 className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline">Desistir</span>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto rounded-md border">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="px-4 py-3 font-medium text-foreground">Vaga</th>
                      <th className="px-4 py-3 font-medium text-foreground">Empresa</th>
                      <th className="px-4 py-3 font-medium text-foreground">Status</th>
                      <th className="px-4 py-3 font-medium text-foreground">Tipo</th>
                      <th className="px-4 py-3 font-medium text-foreground">Data</th>
                      <th className="px-4 py-3 font-medium text-foreground text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr
                        key={app.id}
                        className="border-b last:border-0 hover:bg-muted/30"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`/student/applications/${app.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {app.jobOpening?.title ?? "—"}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {companyName(app)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                            title={STATUS_LABEL[app.status]}
                          >
                            {STATUS_LABEL[app.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {app.isAutoApply ? (
                            <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary" title="Candidatura feita automaticamente com base no seu perfil">
                              Automática
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">Manual</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(app.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" asChild title="Ver detalhes">
                              <Link href={`/student/applications/${app.id}`}>
                                <Eye className="size-4" />
                                <span className="sr-only">Ver detalhes</span>
                              </Link>
                            </Button>
                            {canEditCoverLetter(app) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEditCoverLetter(app)}
                                title="Editar carta"
                                aria-label="Editar carta de apresentação"
                              >
                                <Pencil className="size-4" />
                              </Button>
                            )}
                            {canWithdraw(app) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setConfirmWithdraw(app)}
                                title="Desistir"
                                aria-label="Desistir da candidatura"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Undo2 className="size-4" />
                              </Button>
                            )}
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

      {/* Dialog: Editar carta de apresentação */}
      <Dialog
        open={!!editCoverLetter}
        onOpenChange={(open) => {
          if (!open) {
            setEditCoverLetter(null);
            setEditCoverLetterValue("");
            setEditCoverLetterError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar carta de apresentação</DialogTitle>
            <DialogDescription>
              {editCoverLetter?.jobOpening?.title
                ? `Candidatura: ${editCoverLetter.jobOpening.title}`
                : "Altere a carta de apresentação (entre 10 e 2000 caracteres)."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 px-6 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-cover-letter">Carta de apresentação</Label>
              <Textarea
                id="edit-cover-letter"
                placeholder="Conte por que você se interessa pela vaga..."
                value={editCoverLetterValue}
                onChange={(e) => {
                  setEditCoverLetterValue(e.target.value);
                  setEditCoverLetterError(null);
                }}
                rows={5}
                className="min-h-[120px] resize-y"
                maxLength={COVER_LETTER_MAX + 100}
                aria-invalid={!!editCoverLetterError}
              />
              <p className="text-xs text-muted-foreground">
                {editCoverLetterValue.length} / {COVER_LETTER_MAX} caracteres
              </p>
              {editCoverLetterError && (
                <p className="text-sm text-destructive">{editCoverLetterError}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditCoverLetter(null)}
              disabled={updateCoverLetterMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCoverLetter}
              disabled={updateCoverLetterMutation.isPending}
            >
              {updateCoverLetterMutation.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Desistir da candidatura */}
      <Dialog open={!!confirmWithdraw} onOpenChange={() => setConfirmWithdraw(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desistir da candidatura</DialogTitle>
            <DialogDescription>
              Deseja desistir da candidatura para &quot;
              {confirmWithdraw?.jobOpening?.title ?? "esta vaga"}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmWithdraw(null)}
              disabled={withdrawMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                confirmWithdraw && withdrawMutation.mutate(confirmWithdraw.id)
              }
              disabled={withdrawMutation.isPending}
            >
              {withdrawMutation.isPending ? "Desistindo…" : "Desistir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApplicationsTableSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
