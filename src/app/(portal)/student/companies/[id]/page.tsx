"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  companyService,
  type CompanyRecord,
} from "@/services/company-service";
import {
  jobOpeningService,
  type JobOpeningRecord,
} from "@/services/job-opening-service";
import {
  COMPANY_SIZE_OPTIONS,
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
} from "@/lib/student-form-options";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Briefcase,
  Mail,
  Phone,
  Globe,
  Linkedin,
  Calendar,
} from "lucide-react";

function sizeLabel(size: string): string {
  return COMPANY_SIZE_OPTIONS.find((o) => o.value === size)?.label ?? size;
}

function addressLine(company: CompanyRecord): string {
  const parts = [
    company.locationNumber,
    company.locationComplement,
    company.locationCity,
    company.locationState,
    company.locationZipcode,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : [company.locationCity, company.locationState].filter(Boolean).join(", ") || "—";
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function locationText(job: JobOpeningRecord): string {
  const loc = job.addressCity;
  if (!loc) return "—";
  const parts = [loc, job.addressState].filter(Boolean);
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

export default function StudentCompanyDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const { data: company, isLoading, error } = useQuery({
    queryKey: ["company", id],
    queryFn: () => companyService.findById(id),
    enabled: !!id,
  });

  const { data: jobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ["job-openings", "list", "company", id],
    queryFn: () =>
      jobOpeningService.findMany({
        companyId: id,
        status: "open",
        limit: 50,
        offset: 0,
      }),
    enabled: !!id && !!company,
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
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Link href="/student/companies">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar às empresas
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Empresa não encontrada ou você não tem permissão para visualizá-la.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/student/companies">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar às empresas
          </Button>
        </Link>
      </div>

      {company.bannerUrl && (
        <div className="relative -mx-4 overflow-hidden rounded-lg bg-muted sm:mx-0 sm:rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={company.bannerUrl}
            alt=""
            className="h-40 w-full object-cover sm:h-48"
          />
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-start gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted shadow-sm">
            {company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logoUrl}
                alt={`Logo ${company.tradeName}`}
                width={80}
                height={80}
                className="h-20 w-20 object-cover"
              />
            ) : (
              <Building2 className="h-10 w-10 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-foreground">
              {company.tradeName}
            </h1>
            {company.corporateName && company.corporateName !== company.tradeName && (
              <p className="text-muted-foreground">{company.corporateName}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {company.sector && (
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-4 w-4 shrink-0" />
              {company.sector}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            {sizeLabel(company.size)}
          </span>
          {(company.locationCity || company.locationState) && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0" />
              {[company.locationCity, company.locationState].filter(Boolean).join(", ")}
            </span>
          )}
        </div>
      </div>

      {company.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sobre a empresa</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-muted-foreground">
              {company.description}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {(company.foundedYear || company.websiteUrl || company.linkedinUrl) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company.foundedYear && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4 shrink-0" />
                  Fundada em {company.foundedYear}
                </p>
              )}
              {company.websiteUrl && (
                <a
                  href={company.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  <Globe className="h-4 w-4 shrink-0" />
                  Site
                </a>
              )}
              {company.linkedinUrl && (
                <a
                  href={company.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  <Linkedin className="h-4 w-4 shrink-0" />
                  LinkedIn
                </a>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Contato e localização</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {company.contactEmail && (
              <a
                href={`mailto:${company.contactEmail}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" />
                {company.contactEmail}
              </a>
            )}
            {company.contactPhone && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 shrink-0" />
                {company.contactPhone}
              </p>
            )}
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{addressLine(company)}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Vagas abertas</h2>
        {jobsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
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
        ) : !jobsData?.records.length ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Nenhuma vaga aberta no momento.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobsData.records.map((job) => (
              <Link key={job.id} href={`/student/jobs/${job.id}`}>
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Building2 className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="line-clamp-2 text-base">
                          {job.title}
                        </CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{locationText(job)}</span>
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
                              ? CONTRACT_TYPE_OPTIONS.find((o) => o.value === job.contractType)?.label
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    )}
                    <p className="pt-1 text-muted-foreground">
                      {salaryText(job)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Publicada em {formatDate(job.createdAt)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
