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
import { skillService } from "@/services/skill-service";
import { getUserId } from "@/lib/auth-store";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  BENEFIT_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  SENIORITY_OPTIONS,
  JOB_OPENING_STATUS_OPTIONS,
  COMPANY_SIZE_OPTIONS,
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
  Send,
  CheckCircle2,
  Calendar,
  UserCheck,
  Gift,
} from "lucide-react";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function fullAddressLines(job: JobOpeningRecord): string[] {
  const parts: string[] = [];
  if (job.addressStreet) {
    const street = [job.addressStreet, job.addressNumber].filter(Boolean).join(", ");
    if (street) parts.push(street);
  }
  if (job.addressComplement) parts.push(job.addressComplement);
  if (job.addressNeighborhood) parts.push(job.addressNeighborhood);
  const cityLine = [job.addressCity, job.addressState].filter(Boolean).join(" – ");
  if (cityLine) parts.push(cityLine);
  if (job.addressZipCode) parts.push(`CEP ${job.addressZipCode}`);
  if (job.addressCountry && job.addressCountry !== "Brasil") parts.push(job.addressCountry);
  return parts;
}

function statusLabel(status: string): string {
  return JOB_OPENING_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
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
  return job.status === "open";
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

  const { data: skillsData } = useQuery({
    queryKey: ["skills", "list"],
    queryFn: () => skillService.findMany({ limit: 100 }),
  });
  const allSkills = skillsData?.records ?? [];

  const { data: student } = useQuery({
    queryKey: ["student", "layout", userId],
    queryFn: () => studentService.findMe(),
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

  if (error || !job) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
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
  const statusLabelText = statusLabel(job.status);
  const addressLines = fullAddressLines(job);
  const companySizeLabel =
    job.company?.size != null
      ? COMPANY_SIZE_OPTIONS.find((o) => o.value === job.company?.size)?.label ?? job.company?.size
      : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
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

      {/* Cabeçalho: vaga + empresa */}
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
              {(job.company?.sector || companySizeLabel) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {job.company?.sector && <span>Setor: {job.company.sector}</span>}
                  {companySizeLabel && <span>Tamanho: {companySizeLabel}</span>}
                </div>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-muted-foreground">
                {job.createdAt && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Publicada em {formatDate(job.createdAt)}
                  </span>
                )}
                <span>Status: {statusLabelText}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Seções alinhadas à tela de criação (wizard) */}
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        {/* 1. Informações básicas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg border-b pb-2">
              <FileText className="h-5 w-5" />
              Informações básicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Título</p>
              <p className="text-muted-foreground">{job.title}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Descrição</p>
              <div className="whitespace-pre-wrap text-muted-foreground">
                {job.description}
              </div>
            </div>
            {job.requirements?.length ? (
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Requisitos</p>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  {job.requirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-medium text-foreground">Busca automática de candidatos</p>
                <p className="text-muted-foreground">
                  {job.acceptAutoApply == null
                    ? "—"
                    : job.acceptAutoApply
                      ? "Sim"
                      : "Não"}
                </p>
              </div>
              {(job.startDate || job.endDate) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {job.startDate && (
                    <div>
                      <p className="font-medium text-foreground">Data de início</p>
                      <p className="text-muted-foreground">{formatDate(job.startDate)}</p>
                    </div>
                  )}
                  {job.endDate && (
                    <div>
                      <p className="font-medium text-foreground">Data de término</p>
                      <p className="text-muted-foreground">{formatDate(job.endDate)}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 2. Tipo e remuneração */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg border-b pb-2">
              <Briefcase className="h-5 w-5" />
              Tipo e remuneração
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="font-medium text-foreground">Modelo de trabalho</dt>
                <dd className="text-muted-foreground">
                  {job.workModel ? workModelLabel : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Tipo de contrato</dt>
                <dd className="text-muted-foreground">
                  {job.contractType ? contractTypeLabel : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Escolaridade</dt>
                <dd className="text-muted-foreground">
                  {job.degreeType
                    ? DEGREE_TYPE_OPTIONS.find((o) => o.value === job.degreeType)?.label ?? job.degreeType
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Senioridade</dt>
                <dd className="text-muted-foreground">
                  {job.seniority
                    ? SENIORITY_OPTIONS.find((o) => o.value === job.seniority)?.label ?? job.seniority
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Remuneração</dt>
                <dd className="text-muted-foreground">{salaryText(job)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* 3. Localização */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg border-b pb-2">
              <MapPin className="h-5 w-5" />
              Localização
            </CardTitle>
          </CardHeader>
          <CardContent>
            {addressLines.length > 0 ? (
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {job.addressZipCode && (
                  <div>
                    <dt className="font-medium text-foreground">CEP</dt>
                    <dd className="text-muted-foreground">{job.addressZipCode}</dd>
                  </div>
                )}
                {job.addressStreet && (
                  <div>
                    <dt className="font-medium text-foreground">Logradouro</dt>
                    <dd className="text-muted-foreground">
                      {[job.addressStreet, job.addressNumber].filter(Boolean).join(", ")}
                    </dd>
                  </div>
                )}
                {job.addressComplement && (
                  <div>
                    <dt className="font-medium text-foreground">Complemento</dt>
                    <dd className="text-muted-foreground">{job.addressComplement}</dd>
                  </div>
                )}
                {job.addressNeighborhood && (
                  <div>
                    <dt className="font-medium text-foreground">Bairro</dt>
                    <dd className="text-muted-foreground">{job.addressNeighborhood}</dd>
                  </div>
                )}
                {job.addressCity && (
                  <div>
                    <dt className="font-medium text-foreground">Cidade</dt>
                    <dd className="text-muted-foreground">{job.addressCity}</dd>
                  </div>
                )}
                {job.addressState && (
                  <div>
                    <dt className="font-medium text-foreground">Estado</dt>
                    <dd className="text-muted-foreground">{job.addressState}</dd>
                  </div>
                )}
                {job.addressCountry && (
                  <div>
                    <dt className="font-medium text-foreground">País</dt>
                    <dd className="text-muted-foreground">{job.addressCountry}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-muted-foreground">
                {job.workModel === "remote"
                  ? "Vaga 100% remota — sem endereço fixo."
                  : "Endereço não informado."}
              </p>
            )}
          </CardContent>
        </Card>

        {/* 4. Experiência e perfil */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg border-b pb-2">
              <UserCheck className="h-5 w-5" />
              Experiência e perfil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="font-medium text-foreground">Experiência mínima</dt>
                <dd className="text-muted-foreground">
                  {job.minExperience != null
                    ? `${job.minExperience} ${job.minExperience === 1 ? "ano" : "anos"}`
                    : "—"}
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
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Graduação concluída</dt>
                <dd className="text-muted-foreground">
                  {job.requireCompleteGraduation === true
                    ? "Sim"
                    : job.requireCompleteGraduation === false
                      ? "Não"
                      : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Disponibilidade para realocação</dt>
                <dd className="text-muted-foreground">
                  {job.availableForRelocation === true
                    ? "Sim"
                    : job.availableForRelocation === false
                      ? "Não"
                      : "—"}
                </dd>
              </div>
              {job.requiredSkills?.length ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="font-medium text-foreground mb-1.5 block">Habilidades exigidas</dt>
                  <dd className="flex flex-wrap gap-2">
                    {job.requiredSkills.map((skillId) => {
                      const skill = allSkills.find((s) => s.id === skillId);
                      return (
                        <span
                          key={skillId}
                          className="rounded-md bg-muted px-2.5 py-1 text-sm text-muted-foreground"
                        >
                          {skill?.name ?? skillId}
                        </span>
                      );
                    })}
                  </dd>
                </div>
              ) : null}
            </dl>
          </CardContent>
        </Card>

        {/* 5. Benefícios */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg border-b pb-2">
              <Gift className="h-5 w-5" />
              Benefícios
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {benefitLabels.length > 0 ? (
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Benefícios oferecidos</p>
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
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Nenhum benefício cadastrado.</p>
            )}
            {job.otherBenefits?.length ? (
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Outros benefícios</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {job.otherBenefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
