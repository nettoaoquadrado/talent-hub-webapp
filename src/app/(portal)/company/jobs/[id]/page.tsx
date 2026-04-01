"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  FileText,
  Gift,
  Loader2,
  MapPin,
  Pencil,
  UserCheck,
} from "lucide-react";
import { jobOpeningService, type JobOpeningRecord } from "@/services/job-opening-service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  SENIORITY_OPTIONS,
  BENEFIT_OPTIONS,
  JOB_OPENING_STATUS_OPTIONS,
} from "@/lib/student-form-options";

function statusLabel(value: string): string {
  return JOB_OPENING_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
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

function salaryText(job: JobOpeningRecord): string {
  if (job.salaryMin != null && job.salaryMax != null) {
    return `R$ ${Number(job.salaryMin).toLocaleString("pt-BR")} - R$ ${Number(job.salaryMax).toLocaleString("pt-BR")}`;
  }
  if (job.salary != null) {
    return `R$ ${Number(job.salary).toLocaleString("pt-BR")}`;
  }
  return "A combinar";
}

export default function CompanyJobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { data: job, isLoading, error } = useQuery({
    queryKey: ["job-openings", id],
    queryFn: () => jobOpeningService.findById(id),
    enabled: !!id,
  });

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
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Link href="/company/jobs">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar para vagas
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Vaga não encontrada.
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
    job.benefits?.map((b) => BENEFIT_OPTIONS.find((o) => o.value === b)?.label ?? b) ?? [];
  const addressLines = fullAddressLines(job);

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/company/jobs">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar para vagas
          </Button>
        </Link>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => router.push(`/company/jobs/${job.id}/edit`)}
          title="Editar vaga"
        >
          <Pencil className="h-4 w-4" />
          Editar vaga
        </Button>
      </div>

      {/* Cabeçalho: título e resumo */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg shrink-0">
              <Briefcase className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-2xl font-bold text-foreground">{job.title}</h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-muted-foreground">
                {job.createdAt && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Publicada em {formatDate(job.createdAt)}
                  </span>
                )}
                <span>Status: {statusLabel(job.status)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Seções alinhadas ao wizard de criação / área estudante */}
      <div className="space-y-6">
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
              <div className="whitespace-pre-wrap text-muted-foreground">{job.description}</div>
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
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-foreground">Busca automática de candidatos</dt>
                <dd className="text-muted-foreground">
                  {job.acceptAutoApply == null
                    ? "—"
                    : job.acceptAutoApply
                      ? "Sim"
                      : "Não"}
                </dd>
              </div>
              {job.startDate && (
                <div>
                  <dt className="font-medium text-foreground">Data de início</dt>
                  <dd className="text-muted-foreground">{formatDate(job.startDate)}</dd>
                </div>
              )}
              {job.endDate && (
                <div>
                  <dt className="font-medium text-foreground">Data de término</dt>
                  <dd className="text-muted-foreground">{formatDate(job.endDate)}</dd>
                </div>
              )}
            </dl>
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
                <dd className="text-muted-foreground">{job.workModel ? workModelLabel : "—"}</dd>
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
                    ? DEGREE_TYPE_OPTIONS.find((o) => o.value === job.degreeType)?.label ??
                      job.degreeType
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
