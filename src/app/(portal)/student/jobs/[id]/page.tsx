"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  jobOpeningService,
  type JobOpeningRecord,
} from "@/services/job-opening-service";
import { jobApplicationService } from "@/services/job-application-service";
import { studentService } from "@/services/student-service";
import { getUserId } from "@/lib/auth-store";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  BENEFIT_OPTIONS,
  DEGREE_TYPE_OPTIONS,
} from "@/lib/student-form-options";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  DollarSign,
  FileText,
  CheckSquare,
  Send,
  CheckCircle2,
  Calendar,
} from "lucide-react";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function locationText(job: JobOpeningRecord): string {
  const loc = job.location;
  if (!loc) return "—";
  if (loc.remote) return "Remoto";
  const parts = [loc.city, loc.state, loc.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function salaryText(job: JobOpeningRecord): string {
  if (job.salaryMin != null && job.salaryMax != null) {
    return `R$ ${Number(job.salaryMin).toLocaleString("pt-BR")} - R$ ${Number(job.salaryMax).toLocaleString("pt-BR")}`;
  }
  if (job.salary != null) {
    return `R$ ${Number(job.salary).toLocaleString("pt-BR")}`;
  }
  return "A combinar";
}

function isJobOpen(job: JobOpeningRecord): boolean {
  if (job.status !== "open") return false;
  if (job.expirationDate && new Date(job.expirationDate) < new Date()) return false;
  return true;
}

const COVER_LETTER_MIN = 10;
const COVER_LETTER_MAX = 2000;

export default function StudentJobDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const userId = getUserId();
  const queryClient = useQueryClient();
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [coverLetterError, setCoverLetterError] = useState<string | null>(null);

  const { data: job, isLoading, error } = useQuery({
    queryKey: ["job-opening", id],
    queryFn: () => jobOpeningService.findById(id),
    enabled: !!id,
  });

  const { data: student } = useQuery({
    queryKey: ["student", "layout", userId],
    queryFn: () => studentService.findByUserId(userId ?? ""),
    enabled: !!userId,
  });

  const { data: applicationsData } = useQuery({
    queryKey: ["job-applications", "for-job", id],
    queryFn: () =>
      jobApplicationService.findMany({
        jobId: id,
        limit: 1,
      }),
    enabled: !!id,
  });

  const applyMutation = useMutation({
    mutationFn: (payload: { jobId: string; studentId: string; coverLetter: string | null }) =>
      jobApplicationService.create(payload),
    onSuccess: () => {
      setApplyDialogOpen(false);
      setCoverLetter("");
      setCoverLetterError(null);
      queryClient.invalidateQueries({ queryKey: ["job-applications", "for-job", id] });
      queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      toast.success("Candidatura enviada com sucesso.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  function handleOpenApplyDialog() {
    setCoverLetter("");
    setCoverLetterError(null);
    setApplyDialogOpen(true);
  }

  function validateCoverLetter(value: string): string | null {
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    if (trimmed.length < COVER_LETTER_MIN)
      return `Mínimo ${COVER_LETTER_MIN} caracteres`;
    if (trimmed.length > COVER_LETTER_MAX)
      return `Máximo ${COVER_LETTER_MAX} caracteres`;
    return null;
  }

  function handleSubmitApply() {
    const trimmed = coverLetter.trim();
    const error = validateCoverLetter(coverLetter);
    setCoverLetterError(error ?? null);
    if (error) {
      toast.error(error);
      return;
    }
    if (!student) return;
    applyMutation.mutate({
      jobId: id,
      studentId: student.id,
      coverLetter: trimmed.length > 0 ? trimmed : null,
    });
  }

  const hasApplied = (applicationsData?.records?.length ?? 0) > 0;
  const canApply = !!student && !!job && isJobOpen(job) && !hasApplied;
  const jobClosedOrExpired = !!job && !isJobOpen(job);

  if (isLoading) {
    return (
      <div className="space-y-6">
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

  if (error || !job) {
    return (
      <div className="space-y-6">
        <Link href="/student/jobs">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar às vagas
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Vaga não encontrada ou você não tem permissão para visualizá-la.
          </CardContent>
        </Card>
      </div>
    );
  }

  const workModelLabel =
    WORK_MODEL_OPTIONS.find((o) => o.value === job.workModel)?.label ?? job.workModel;
  const contractTypeLabel =
    CONTRACT_TYPE_OPTIONS.find((o) => o.value === job.contractType)?.label ?? job.contractType;
  const benefitLabels =
    job.benefits?.map(
      (b) => BENEFIT_OPTIONS.find((o) => o.value === b)?.label ?? b
    ) ?? [];
  const companyName = job.company?.tradeName ?? job.company?.corporateName ?? "Empresa";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/student/jobs">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar às vagas
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          {hasApplied ? (
            <Button disabled className="gap-2" title="Você já se candidatou a esta vaga">
              <CheckCircle2 className="h-4 w-4" />
              Candidatura enviada
            </Button>
          ) : jobClosedOrExpired ? (
            <Button disabled className="gap-2" variant="secondary">
              Vaga encerrada
            </Button>
          ) : (
            <Button
              className="gap-2"
              onClick={handleOpenApplyDialog}
              disabled={!student || applyMutation.isPending}
              title={!student ? "Complete seu perfil para se candidatar" : undefined}
            >
              {applyMutation.isPending ? (
                <>Enviando...</>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Candidatar-se
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Candidatar-se à vaga</DialogTitle>
            <DialogDescription>
              Preencha a carta de apresentação (opcional). Se informada, deve ter entre{" "}
              {COVER_LETTER_MIN} e {COVER_LETTER_MAX} caracteres.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 px-6 py-2">
            <div className="space-y-2">
              <Label htmlFor="apply-cover-letter">Carta de apresentação (opcional)</Label>
              <Textarea
                id="apply-cover-letter"
                placeholder="Conte por que você se interessa pela vaga e como seu perfil se encaixa..."
                value={coverLetter}
                onChange={(e) => {
                  setCoverLetter(e.target.value);
                  setCoverLetterError(null);
                }}
                rows={5}
                className="resize-y min-h-[120px]"
                maxLength={COVER_LETTER_MAX + 100}
                aria-invalid={!!coverLetterError}
              />
              <p className="text-xs text-muted-foreground">
                {coverLetter.length} / {COVER_LETTER_MAX} caracteres
              </p>
              {coverLetterError && (
                <p className="text-sm text-destructive">{coverLetterError}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApplyDialogOpen(false)}
              disabled={applyMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmitApply}
              disabled={applyMutation.isPending}
              className="gap-2"
            >
              {applyMutation.isPending ? (
                <>Enviando...</>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Enviar candidatura
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cabeçalho da vaga */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <Avatar className="h-14 w-14 shrink-0 rounded-xl">
              <AvatarImage
                src={job.company?.logoUrl ?? undefined}
                alt=""
                className="object-cover"
              />
              <AvatarFallback className="rounded-xl bg-muted text-lg">
                {companyName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-2xl font-bold text-foreground">{job.title}</h1>
              <p className="text-muted-foreground">{companyName}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {locationText(job)}
                </span>
                {job.workModel && (
                  <span className="flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 shrink-0" />
                    {workModelLabel}
                  </span>
                )}
                {job.contractType && (
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4 shrink-0" />
                    {contractTypeLabel}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 shrink-0" />
                  {salaryText(job)}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                {job.createdAt && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Publicada em {formatDate(job.createdAt)}
                  </span>
                )}
                {job.expirationDate && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Validade: {formatDate(job.expirationDate)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5" />
                Descrição
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-muted-foreground">
                {job.description}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CheckSquare className="h-5 w-5" />
                Exigências
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {job.requirements?.length ? (
                <div>
                  <p className="mb-2 font-medium text-foreground">Requisitos</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {job.requirements.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <dl className="grid gap-2 text-sm sm:grid-cols-1">
                <div>
                  <dt className="font-medium text-foreground">Formação exigida</dt>
                  <dd className="text-muted-foreground">
                    {job.degreeType
                      ? DEGREE_TYPE_OPTIONS.find((o) => o.value === job.degreeType)?.label ??
                        job.degreeType
                      : "Não especificado"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Experiência</dt>
                  <dd className="text-muted-foreground">
                    {job.minExperience != null || job.maxExperience != null
                      ? job.minExperience != null && job.maxExperience != null
                        ? `${job.minExperience} a ${job.maxExperience} anos`
                        : job.minExperience != null
                          ? `A partir de ${job.minExperience} anos`
                          : `Até ${job.maxExperience} anos`
                      : "Não especificado"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Faixa etária</dt>
                  <dd className="text-muted-foreground">
                    {job.minAge != null || job.maxAge != null
                      ? job.minAge != null && job.maxAge != null
                        ? `${job.minAge} a ${job.maxAge} anos`
                        : job.minAge != null
                          ? `A partir de ${job.minAge} anos`
                          : `Até ${job.maxAge} anos`
                      : "Não especificado"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Graduação concluída</dt>
                  <dd className="text-muted-foreground">
                    {job.requireCompleteGraduation === true
                      ? "Sim"
                      : job.requireCompleteGraduation === false
                        ? "Não"
                        : "Não especificado"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Disponibilidade para realocação</dt>
                  <dd className="text-muted-foreground">
                    {job.availableForRelocation === true
                      ? "Sim"
                      : job.availableForRelocation === false
                        ? "Não"
                        : "Não especificado"}
                  </dd>
                </div>
                {job.requiredSkills?.length ? (
                  <div>
                    <dt className="font-medium text-foreground">Habilidades exigidas</dt>
                    <dd className="text-muted-foreground">
                      {job.requiredSkills.length} habilidade
                      {job.requiredSkills.length !== 1 ? "s" : ""} exigida
                      {job.requiredSkills.length !== 1 ? "s" : ""}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {benefitLabels.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Benefícios</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {benefitLabels.map((label) => (
                    <span
                      key={label}
                      className="rounded-md bg-muted px-3 py-1.5 text-sm text-muted-foreground"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {job.otherBenefits?.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Outros benefícios</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {job.otherBenefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
