"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import {
  jobApplicationService,
  type JobApplicationRecord,
  type JobApplicationStatusValue,
  JOB_APPLICATION_STATUS,
  FINAL_STATUSES,
  getAllowedNextStatusForCompany,
} from "@/services/job-application-service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  FileCheck,
  FileText,
  MessageSquare,
  User,
  ExternalLink,
  Sparkles,
  Loader2,
  BarChart3,
} from "lucide-react";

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

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function studentName(app: JobApplicationRecord): string {
  return app.student?.fullName ?? "—";
}

export default function CompanyApplicationDetailPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const id = params?.id as string;

  const [newStatus, setNewStatus] = useState<JobApplicationStatusValue | "">("");
  const [feedback, setFeedback] = useState("");

  const { data: application, isLoading, error } = useQuery({
    queryKey: ["job-application", id],
    queryFn: () => jobApplicationService.findById(id),
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { status: JobApplicationStatusValue; feedback?: string | null }) =>
      jobApplicationService.updateStatus(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-application", id] });
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      setNewStatus("");
      setFeedback("");
      toast.success("Status atualizado.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const computeScoreMutation = useMutation({
    mutationFn: () => jobApplicationService.computeScore(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-application", id] });
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      toast.success("Score calculado. Use-o para comparar candidatos.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const hasAutoComputedScoreRef = useRef<string | null>(null);
  useEffect(() => {
    if (!application?.id) return;
    if (hasAutoComputedScoreRef.current !== null && hasAutoComputedScoreRef.current !== application.id) {
      hasAutoComputedScoreRef.current = null;
    }
    if (application.finalScore != null) return;
    if (hasAutoComputedScoreRef.current === application.id) return;
    hasAutoComputedScoreRef.current = application.id;
    computeScoreMutation.mutate();
  }, [application?.id, application?.finalScore]);

  const nextStatusOptions = application ? getAllowedNextStatusForCompany(application.status) : [];
  const canUpdateStatus =
    application &&
    !FINAL_STATUSES.includes(application.status) &&
    nextStatusOptions.length > 0;

  function handleUpdateStatus() {
    if (!newStatus || !application) return;
    updateStatusMutation.mutate({
      status: newStatus as JobApplicationStatusValue,
      feedback: feedback.trim() || null,
    });
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Skeleton className="h-9 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Link href="/company/applications">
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

  const jobId = application.jobId ?? application.jobOpening?.id;

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/company/applications">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="size-4" />
            Voltar às candidaturas
          </Button>
        </Link>
        <div className="flex flex-wrap gap-2">
          {jobId && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/company/jobs/${jobId}`} className="gap-2">
                <ExternalLink className="size-4" />
                Ver vaga
              </Link>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href={`/company/students/${application.studentId}`} className="gap-2">
              <User className="size-4" />
              Ver perfil do candidato
            </Link>
          </Button>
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
                {studentName(application)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {application.isAutoApply && (
                <span
                  className="inline-flex rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary"
                  title="Candidatura criada automaticamente pelo sistema com base no perfil do candidato"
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
        </CardHeader>
        <CardContent className="space-y-6">
          {(application.finalScore != null || application.scoreBreakdown || application.aiInsights) && (
            <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BarChart3 className="size-4" />
                Fit com a vaga
              </h3>
              {application.finalScore != null && (
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex items-center justify-center w-12 h-12 rounded-full text-lg font-bold tabular-nums"
                    title="Score 0–100"
                    style={{
                      backgroundColor:
                        application.finalScore >= 70
                          ? "hsl(var(--chart-2) / 0.25)"
                          : application.finalScore >= 50
                            ? "hsl(var(--chart-3) / 0.25)"
                            : "hsl(var(--muted))",
                      color:
                        application.finalScore >= 70
                          ? "hsl(var(--chart-2))"
                          : application.finalScore >= 50
                            ? "hsl(var(--chart-3))"
                            : "hsl(var(--muted-foreground))",
                    }}
                  >
                    {application.finalScore}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Quanto maior, melhor o encaixe do candidato com a vaga (skills, formação, experiência, local e salário).
                  </span>
                </div>
              )}
              {application.scoreBreakdown && typeof application.scoreBreakdown === "object" && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {[
                    { key: "skillsMatch", label: "Skills", max: 35 },
                    { key: "educationMatch", label: "Formação", max: 20 },
                    { key: "experienceMatch", label: "Experiência", max: 15 },
                    { key: "locationMatch", label: "Local", max: 15 },
                    { key: "salaryMatch", label: "Salário", max: 15 },
                  ].map(({ key, label, max }) => {
                    const value = application.scoreBreakdown?.[key as keyof typeof application.scoreBreakdown];
                    if (value == null) return null;
                    return (
                      <div key={key} className="flex flex-col gap-1">
                        <span className="text-muted-foreground">{label}</span>
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary/70 transition-all"
                            style={{ width: `${Math.min(100, (Number(value) / max) * 100)}%` }}
                          />
                        </div>
                        <span className="font-medium tabular-nums">{value}/{max}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {application.aiInsights && (
                <div className="pt-2 border-t border-border">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-1">
                    <Sparkles className="size-3.5" />
                    Resumo para o recrutador
                  </p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">
                    {application.aiInsights}
                  </p>
                </div>
              )}
            </div>
          )}

          {application.finalScore == null && (
            <div className="rounded-lg border border-dashed border-border bg-muted/10 p-4">
              <p className="text-sm text-muted-foreground mb-3">
                O score está sendo calculado ou o serviço de IA pode estar indisponível. Você pode tentar calcular agora.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => computeScoreMutation.mutate()}
                disabled={computeScoreMutation.isPending}
                className="gap-2"
              >
                {computeScoreMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Calculando…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Calcular score agora
                  </>
                )}
              </Button>
            </div>
          )}

          {application.finalScore != null && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => computeScoreMutation.mutate()}
                disabled={computeScoreMutation.isPending}
                className="gap-1.5 text-muted-foreground"
              >
                {computeScoreMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>Recalcular score</>
                )}
              </Button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 text-sm">
              <Briefcase className="size-4 text-muted-foreground shrink-0" />
              <div>
                <span className="text-muted-foreground block">Vaga</span>
                {jobId ? (
                  <Link href={`/company/jobs/${jobId}`} className="font-medium text-primary hover:underline">
                    {application.jobOpening?.title ?? "—"}
                  </Link>
                ) : (
                  <span className="font-medium">{application.jobOpening?.title ?? "—"}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <User className="size-4 text-muted-foreground shrink-0" />
              <div>
                <span className="text-muted-foreground block">Candidato</span>
                <Link
                  href={`/company/students/${application.studentId}`}
                  className="font-medium text-primary hover:underline"
                >
                  {studentName(application)}
                </Link>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="size-4 text-muted-foreground shrink-0" />
              <div>
                <span className="text-muted-foreground block">Data da candidatura</span>
                <span className="font-medium">{formatDate(application.createdAt)}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="size-4 text-muted-foreground shrink-0" />
              <div>
                <span className="text-muted-foreground block">Atualizado em</span>
                <span className="font-medium">{formatDate(application.updatedAt)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="size-4" />
              Carta de apresentação
            </h3>
            {application.coverLetter ? (
              <p className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
                {application.coverLetter}
              </p>
            ) : (
              <p className="rounded-md border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
                Candidato não enviou carta de apresentação.
              </p>
            )}
          </div>

          {((application.feedbacks?.length ?? 0) > 0 || application.feedback) && (
            <div>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                <MessageSquare className="size-4" />
                Histórico de feedback
              </h3>
              <div className="space-y-3">
                {application.feedbacks?.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-md border bg-muted/30 p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-2 text-muted-foreground">
                      <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                        {STATUS_LABEL[fb.status]}
                      </span>
                      <span>{formatDate(fb.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">
                      {fb.feedback}
                    </p>
                  </div>
                ))}
                {(!application.feedbacks?.length && application.feedback) && (
                  <p className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
                    {application.feedback}
                  </p>
                )}
              </div>
            </div>
          )}

          {canUpdateStatus && (
            <div className="rounded-md border border-border bg-muted/20 p-4 space-y-4">
              <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FileCheck className="size-4" />
                Atualizar status
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="new-status">Novo status</Label>
                  <select
                    id="new-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus((e.target.value || "") as JobApplicationStatusValue | "")}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="">Selecione...</option>
                    {nextStatusOptions.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABEL[status]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="feedback">Feedback (opcional, min. 10 caracteres)</Label>
                <Textarea
                  id="feedback"
                  placeholder="Mensagem para o candidato..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={3}
                  className="resize-y"
                />
              </div>
              <Button
                onClick={handleUpdateStatus}
                disabled={!newStatus || updateStatusMutation.isPending}
              >
                {updateStatusMutation.isPending ? "Salvando…" : "Salvar status"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
