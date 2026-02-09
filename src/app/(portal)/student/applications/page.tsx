"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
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
import { Eye, Trash2, Pencil } from "lucide-react";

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

/** Status em que não pode excluir (backend: hired) */
const CANNOT_DELETE_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.HIRED,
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
  const [confirmDelete, setConfirmDelete] = useState<JobApplicationRecord | null>(null);
  const [editCoverLetter, setEditCoverLetter] = useState<JobApplicationRecord | null>(null);
  const [editCoverLetterValue, setEditCoverLetterValue] = useState("");
  const [editCoverLetterError, setEditCoverLetterError] = useState<string | null>(null);

  const { data: student, isLoading: loadingStudent } = useQuery({
    queryKey: ["student", "applications", userId],
    queryFn: () => studentService.findByUserId(userId ?? ""),
    enabled: !!userId,
  });

  const { data: applicationsData, isLoading: loadingApplications } = useQuery({
    queryKey: ["job-applications", "list", student?.id],
    queryFn: () =>
      jobApplicationService.findMany({
        limit: 100,
        offset: 0,
      }),
    enabled: !!student?.id,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobApplicationService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setConfirmDelete(null);
      toast.success("Candidatura excluída.");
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
  const canDelete = (app: JobApplicationRecord) =>
    !CANNOT_DELETE_STATUSES.includes(app.status);
  const canEditCoverLetter = (app: JobApplicationRecord) =>
    CAN_EDIT_COVER_LETTER_STATUSES.includes(app.status);

  const isLoading = loadingStudent || loadingApplications;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Candidaturas</h1>
        <p className="text-muted-foreground">
          Acompanhe suas candidaturas e status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Suas candidaturas</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <ApplicationsTableSkeleton />
          ) : applications.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">
              Você ainda não se candidatou a nenhuma vaga.{" "}
              <Link href="/student/jobs" className="text-primary underline">
                Ver vagas abertas
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 font-medium text-foreground">Vaga</th>
                    <th className="px-4 py-3 font-medium text-foreground">Empresa</th>
                    <th className="px-4 py-3 font-medium text-foreground">Status</th>
                    <th className="px-4 py-3 font-medium text-foreground">
                      Data da candidatura
                    </th>
                    <th className="px-4 py-3 font-medium text-foreground text-right">
                      Ações
                    </th>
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
                              title="Editar carta de apresentação"
                              aria-label="Editar carta de apresentação"
                            >
                              <Pencil className="size-4" />
                            </Button>
                          )}
                          {canDelete(app) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setConfirmDelete(app)}
                              title="Excluir candidatura"
                              aria-label="Excluir candidatura"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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

      {/* Dialog: Excluir */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir candidatura</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir esta candidatura para &quot;
              {confirmDelete?.jobOpening?.title ?? "esta vaga"}&quot;? O registro
              será removido do sistema.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                confirmDelete && deleteMutation.mutate(confirmDelete.id)
              }
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Excluindo…" : "Excluir"}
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
