"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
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
import { WORK_MODEL_OPTIONS, CONTRACT_TYPE_OPTIONS } from "@/lib/student-form-options";
import {
  ArrowLeft,
  Building2,
  Briefcase,
  Calendar,
  FileText,
  Info,
  MessageSquare,
  Undo2,
  ExternalLink,
  Pencil,
  MapPin,
  DollarSign,
  CheckSquare,
} from "lucide-react";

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

const CAN_WITHDRAW_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.APPLIED,
  JOB_APPLICATION_STATUS.REVIEWING,
];

const CAN_EDIT_COVER_LETTER_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.APPLIED,
  JOB_APPLICATION_STATUS.REVIEWING,
];

const COVER_LETTER_MIN = 10;
const COVER_LETTER_MAX = 2000;

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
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

function jobLocation(job: JobApplicationRecord["jobOpening"]): string {
  const loc = job?.location;
  if (!loc) return "—";
  if (loc.remote) return "Remoto";
  const parts = [loc.city, loc.state, loc.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function jobSalary(job: JobApplicationRecord["jobOpening"]): string {
  if (!job) return "—";
  if (job.salaryMin != null && job.salaryMax != null) {
    return `R$ ${Number(job.salaryMin).toLocaleString("pt-BR")} - R$ ${Number(job.salaryMax).toLocaleString("pt-BR")}`;
  }
  if (job.salary != null) {
    return `R$ ${Number(job.salary).toLocaleString("pt-BR")}`;
  }
  return "A combinar";
}

export default function StudentApplicationDetailPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const id = params?.id as string;

  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [editCoverLetterOpen, setEditCoverLetterOpen] = useState(false);
  const [editCoverLetterValue, setEditCoverLetterValue] = useState("");
  const [editCoverLetterError, setEditCoverLetterError] = useState<string | null>(null);

  const { data: application, isLoading, error } = useQuery({
    queryKey: ["job-application", id],
    queryFn: () => jobApplicationService.findById(id),
    enabled: !!id,
  });

  const withdrawMutation = useMutation({
    mutationFn: () =>
      jobApplicationService.updateStatus(id, {
        status: JOB_APPLICATION_STATUS.WITHDRAWN,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-application", id] });
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setConfirmWithdraw(false);
      toast.success("Candidatura desistida com sucesso.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const updateCoverLetterMutation = useMutation({
    mutationFn: (coverLetter: string) =>
      jobApplicationService.updateCoverLetter(id, { coverLetter }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-application", id] });
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setEditCoverLetterOpen(false);
      setEditCoverLetterValue("");
      setEditCoverLetterError(null);
      toast.success("Carta de apresentação atualizada.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  function openEditCoverLetter() {
    setEditCoverLetterValue(application?.coverLetter ?? "");
    setEditCoverLetterError(null);
    setEditCoverLetterOpen(true);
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
    if (err) return;
    if (trimmed.length < COVER_LETTER_MIN) {
      setEditCoverLetterError(`Mínimo ${COVER_LETTER_MIN} caracteres`);
      return;
    }
    updateCoverLetterMutation.mutate(trimmed);
  }

  const canWithdraw =
    application && CAN_WITHDRAW_STATUSES.includes(application.status);
  const canEditCoverLetter =
    application && CAN_EDIT_COVER_LETTER_STATUSES.includes(application.status);
  const jobId = application?.jobId ?? application?.jobOpening?.id;
  const job = application?.jobOpening;
  const workModelLabel = job?.workModel
    ? WORK_MODEL_OPTIONS.find((o) => o.value === job.workModel)?.label ?? job.workModel
    : null;
  const contractTypeLabel = job?.contractType
    ? CONTRACT_TYPE_OPTIONS.find((o) => o.value === job.contractType)?.label ?? job.contractType
    : null;

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Link href="/student/applications">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="size-4" />
            Voltar às candidaturas
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Candidatura não encontrada ou você não tem permissão para visualizá-la.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/student/applications">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="size-4" />
            Voltar às candidaturas
          </Button>
        </Link>
        <div className="flex flex-wrap gap-2">
          {jobId && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/student/jobs/${jobId}`} className="gap-2">
                <ExternalLink className="size-4" />
                Ver vaga
              </Link>
            </Button>
          )}
          {canEditCoverLetter && (
            <Button
              variant="outline"
              size="sm"
              onClick={openEditCoverLetter}
              className="gap-2"
              disabled={updateCoverLetterMutation.isPending}
            >
              <Pencil className="size-4" />
              Editar carta
            </Button>
          )}
          {canWithdraw && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmWithdraw(true)}
              className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
              disabled={withdrawMutation.isPending}
            >
              <Undo2 className="size-4" />
              Desistir da candidatura
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-xl">
                {application.jobOpening?.title ?? "Candidatura"}
              </CardTitle>
              <p className="mt-1 text-muted-foreground">
                {companyName(application)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {application.isAutoApply && (
                <span
                  className="inline-flex rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary"
                  title="Esta candidatura foi criada automaticamente com base no seu perfil"
                >
                  Candidatura automática
                </span>
              )}
              <span
                className="inline-flex rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground"
                title={STATUS_LABEL[application.status]}
              >
                {STATUS_LABEL[application.status]}
              </span>
            </div>
          </div>
          {application.isAutoApply && (
            <p className="text-sm text-muted-foreground mt-2">
              Esta candidatura foi feita automaticamente pelo sistema com base no seu perfil e no match com a vaga. Você pode editar a carta de apresentação ou desistir da candidatura conforme as regras da vaga.
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 text-sm">
              <Briefcase className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Vaga:</span>
              <span className="font-medium">
                {application.jobOpening?.title ?? "—"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Building2 className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Empresa:</span>
              <span className="font-medium">{companyName(application)}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Candidatura em:</span>
              <span className="font-medium">
                {formatDate(application.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Atualizado em:</span>
              <span className="font-medium">
                {formatDate(application.updatedAt)}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FileText className="size-4" />
                Carta de apresentação
              </h3>
              {canEditCoverLetter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={openEditCoverLetter}
                  className="gap-1.5"
                  disabled={updateCoverLetterMutation.isPending}
                >
                  <Pencil className="size-3.5" />
                  Editar
                </Button>
              )}
            </div>
            {application.coverLetter ? (
              <p className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
                {application.coverLetter}
              </p>
            ) : (
              <p className="rounded-md border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
                Não enviada
              </p>
            )}
          </div>

          {job && (job.description || (job.requirements && job.requirements.length > 0) || workModelLabel || contractTypeLabel || job.location || job.salary != null || job.salaryMin != null) && (
            <div>
              <h3 className="mb-3 text-sm font-medium text-foreground">
                Informações da vaga
              </h3>
              <div className="space-y-4 rounded-md border bg-muted/20 p-4">
                {job.description && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted-foreground">Descrição</p>
                    <p className="whitespace-pre-wrap text-sm text-foreground">
                      {job.description}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {workModelLabel && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Briefcase className="size-3.5" />
                      {workModelLabel}
                    </span>
                  )}
                  {contractTypeLabel && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <FileText className="size-3.5" />
                      {contractTypeLabel}
                    </span>
                  )}
                  {(job.location?.remote || job.location?.city || job.location?.state) && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="size-3.5" />
                      {jobLocation(job)}
                    </span>
                  )}
                  {(job.salary != null || job.salaryMin != null || job.salaryMax != null) && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <DollarSign className="size-3.5" />
                      {jobSalary(job)}
                    </span>
                  )}
                </div>
                {job.requirements && job.requirements.length > 0 && (
                  <div>
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <CheckSquare className="size-3.5" />
                      Requisitos
                    </p>
                    <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
                      {job.requirements.map((req, i) => (
                        <li key={i}>{req}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {((application.feedbacks && application.feedbacks.length > 0) ||
            application.feedback) && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <MessageSquare className="size-4" />
                Feedbacks da empresa
              </h3>
              <div className="space-y-4">
                {application.feedbacks && application.feedbacks.length > 0 ? (
                  application.feedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="rounded-md border bg-muted/30 p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span
                          className="inline-flex rounded-full bg-muted px-2 py-0.5 font-medium"
                          title={STATUS_LABEL[fb.status]}
                        >
                          {STATUS_LABEL[fb.status]}
                        </span>
                        <span>{formatDate(fb.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-foreground">
                        {fb.feedback}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
                    {application.feedback}
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmWithdraw} onOpenChange={setConfirmWithdraw}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desistir da candidatura</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja desistir da candidatura para &quot;
              {application.jobOpening?.title ?? "esta vaga"}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmWithdraw(false)}
              disabled={withdrawMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={() => withdrawMutation.mutate()}
              disabled={withdrawMutation.isPending}
            >
              {withdrawMutation.isPending ? "Desistindo…" : "Desistir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editCoverLetterOpen}
        onOpenChange={(open) => {
          if (!open) {
            setEditCoverLetterOpen(false);
            setEditCoverLetterValue("");
            setEditCoverLetterError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar carta de apresentação</DialogTitle>
            <DialogDescription>
              Altere a carta de apresentação (entre {COVER_LETTER_MIN} e {COVER_LETTER_MAX} caracteres).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 px-6 py-2">
            <div className="space-y-2">
              <Label htmlFor="detail-edit-cover-letter">Carta de apresentação</Label>
              <Textarea
                id="detail-edit-cover-letter"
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
              onClick={() => setEditCoverLetterOpen(false)}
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
    </div>
  );
}
