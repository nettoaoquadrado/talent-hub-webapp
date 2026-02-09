"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  Briefcase,
  TrendingUp,
  Building2,
  FileCheck,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { getUserId } from "@/lib/auth-store";
import { studentService } from "@/services/student-service";
import {
  jobApplicationService,
  type JobApplicationRecord,
  type JobApplicationStatusValue,
  JOB_APPLICATION_STATUS,
} from "@/services/job-application-service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import type { StudentView } from "@/services/student-service";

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

const STATUS_ACTIVE: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.APPLIED,
  JOB_APPLICATION_STATUS.REVIEWING,
  JOB_APPLICATION_STATUS.INTERVIEWING,
];

const STATUS_OFFERS: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.OFFER_SENT,
  JOB_APPLICATION_STATUS.HIRED,
];

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Hoje";
  if (diffDays === 1) return "Ontem";
  if (diffDays < 7) return `Há ${diffDays} dias`;
  if (diffDays < 30) return `Há ${Math.floor(diffDays / 7)} sem.`;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function companyName(view: StudentView): string {
  const c = view.company;
  if (!c) return "Empresa";
  return (c as { trade_name?: string }).trade_name ?? (c as { tradeName?: string }).tradeName ?? "Empresa";
}

function companyLogo(view: StudentView): string | null {
  const c = view.company;
  if (!c) return null;
  return (c as { logo_url?: string }).logo_url ?? (c as { logoUrl?: string }).logoUrl ?? null;
}

export default function StudentDashboardPage() {
  const userId = getUserId();

  const { data: student, isLoading: loadingStudent } = useQuery({
    queryKey: ["student", "dashboard", userId],
    queryFn: () => studentService.findByUserId(userId ?? ""),
    enabled: !!userId,
  });

  const { data: applicationsData, isLoading: loadingApplications } = useQuery({
    queryKey: ["job-applications", "dashboard", student?.id],
    queryFn: () =>
      jobApplicationService.findMany({
        limit: 10,
        offset: 0,
      }),
    enabled: !!student?.id,
  });

  const applications = applicationsData?.records ?? [];
  const views = student?.views ?? [];
  const sortedViews = [...views].sort(
    (a, b) => new Date(b.viewedAt).getTime() - new Date(a.viewedAt).getTime()
  );
  const recentViews = sortedViews.slice(0, 5);
  const recentApplications = applications
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 5);

  const totalApplications = applications.length;
  const activeCount = applications.filter((a) =>
    STATUS_ACTIVE.includes(a.status)
  ).length;
  const offersCount = applications.filter((a) =>
    STATUS_OFFERS.includes(a.status)
  ).length;

  const progress = student?.progressPercentage ?? 0;
  const performance = student?.performancePercentage ?? 0;
  const showProgress = progress > 0 || performance > 0;

  const isLoading = loadingStudent;
  const hasStudent = !!student;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {hasStudent ? `Olá, ${student.fullName.split(" ")[0]}!` : "Dashboard"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Visão geral do seu perfil, visualizações e candidaturas.
        </p>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : !hasStudent ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Não foi possível carregar seu perfil. Faça login para ver o
            dashboard.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stats */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Visualizações do perfil"
              value={views.length}
              icon={Eye}
              href="/student/resume"
              linkLabel="Ver perfil"
            />
            <StatCard
              title="Candidaturas"
              value={totalApplications}
              icon={Briefcase}
              href="/student/applications"
              linkLabel="Ver todas"
            />
            <StatCard
              title="Em andamento"
              value={activeCount}
              icon={FileCheck}
              subtitle="em análise ou entrevista"
            />
            <StatCard
              title="Ofertas / Contratações"
              value={offersCount}
              icon={TrendingUp}
            />
          </section>

          {/* Progress & Performance (optional) */}
          {showProgress && (
            <section className="grid gap-4 sm:grid-cols-2">
              {progress > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Sparkles className="size-4 text-primary" />
                      Conclusão do perfil
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.min(100, progress)}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium tabular-nums text-muted-foreground">
                        {Math.round(progress)}%
                      </span>
                    </div>
                    <Button variant="link" className="mt-2 h-auto p-0" asChild>
                      <Link href="/student/resume">Completar perfil</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
              {performance > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <TrendingUp className="size-4 text-primary" />
                      Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-chart-2 transition-all"
                          style={{ width: `${Math.min(100, performance)}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium tabular-nums text-muted-foreground">
                        {Math.round(performance)}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </section>
          )}

          {/* Two columns: Who viewed | Recent applications */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Quem viu seu perfil */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="size-4 text-primary" />
                  Quem viu seu perfil
                </CardTitle>
                {views.length > 0 && (
                  <span className="text-sm text-muted-foreground">
                    {views.length} {views.length === 1 ? "visualização" : "visualizações"}
                  </span>
                )}
              </CardHeader>
              <CardContent>
                {loadingStudent ? (
                  <ProfileViewsSkeleton />
                ) : recentViews.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Nenhuma empresa visualizou seu perfil ainda. Complete e
                    divulgue seu currículo para aumentar a visibilidade.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {recentViews.map((view, i) => (
                      <li
                        key={`${view.viewedAt}-${i}`}
                        className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2"
                      >
                        <Avatar size="sm" className="size-9 shrink-0">
                          <AvatarImage
                            src={companyLogo(view) ?? undefined}
                            alt=""
                          />
                          <AvatarFallback className="text-xs">
                            {companyName(view).slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {companyName(view)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatRelativeDate(view.viewedAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {views.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 w-full"
                    asChild
                  >
                    <Link href="/student/resume" className="flex items-center gap-1">
                      Ver meu perfil
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Candidaturas recentes */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase className="size-4 text-primary" />
                  Candidaturas recentes
                </CardTitle>
                {totalApplications > 0 && (
                  <span className="text-sm text-muted-foreground">
                    {totalApplications} no total
                  </span>
                )}
              </CardHeader>
              <CardContent>
                {loadingApplications ? (
                  <ApplicationsSkeleton />
                ) : recentApplications.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Você ainda não se candidatou a nenhuma vaga. Confira as vagas
                    abertas e candidate-se.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {recentApplications.map((app) => (
                      <RecentApplicationItem key={app.id} application={app} />
                    ))}
                  </ul>
                )}
                {totalApplications > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 w-full"
                    asChild
                  >
                    <Link
                      href="/student/applications"
                      className="flex items-center gap-1"
                    >
                      Ver todas as candidaturas
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  href,
  linkLabel,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
        {href && linkLabel && (
          <Button variant="link" className="mt-1 h-auto p-0 text-primary" asChild>
            <Link href={href}>{linkLabel}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function RecentApplicationItem({
  application,
}: {
  application: JobApplicationRecord;
}) {
  const job = application.jobOpening;
  const company = job?.company;
  const jobTitle = job?.title ?? "Vaga";
  const companyName =
    company?.tradeName ?? (company as { trade_name?: string })?.trade_name ?? "Empresa";

  return (
    <li className="flex flex-col gap-1 rounded-lg border bg-muted/30 px-3 py-2">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate font-medium text-foreground">{jobTitle}</p>
        <span
          className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
          title={STATUS_LABEL[application.status]}
        >
          {STATUS_LABEL[application.status]}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{companyName}</p>
      <p className="text-xs text-muted-foreground">
        Atualizado {formatRelativeDate(application.updatedAt)}
      </p>
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function ProfileViewsSkeleton() {
  return (
    <ul className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </ul>
  );
}

function ApplicationsSkeleton() {
  return (
    <ul className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </ul>
  );
}
