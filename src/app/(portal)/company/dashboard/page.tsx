"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Building2,
  Briefcase,
  FileCheck,
  TrendingUp,
  Users,
  ArrowRight,
  ClipboardList,
} from "lucide-react";
import { companyService } from "@/services/company-service";
import { jobOpeningService } from "@/services/job-opening-service";
import {
  jobApplicationService,
  JOB_APPLICATION_STATUS,
  type JobApplicationStatusValue,
} from "@/services/job-application-service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";

const JOB_STATUS_LABEL: Record<string, string> = {
  open: "Abertas",
  draft: "Rascunho",
  closed: "Fechadas",
  on_hold: "Pausadas",
};

const APPLICATION_STATUS_LABEL: Record<JobApplicationStatusValue, string> = {
  [JOB_APPLICATION_STATUS.APPLIED]: "Enviadas",
  [JOB_APPLICATION_STATUS.REVIEWING]: "Em análise",
  [JOB_APPLICATION_STATUS.INTERVIEWING]: "Em entrevista",
  [JOB_APPLICATION_STATUS.OFFER_SENT]: "Proposta enviada",
  [JOB_APPLICATION_STATUS.HIRED]: "Contratados",
  [JOB_APPLICATION_STATUS.REJECTED]: "Rejeitados",
  [JOB_APPLICATION_STATUS.WITHDRAWN]: "Desistências",
  [JOB_APPLICATION_STATUS.EXPIRED]: "Expiradas",
};

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "var(--muted-foreground)",
];

function lastNDays(n: number): { date: string; label: string; count: number }[] {
  const result: { date: string; label: string; count: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
      count: 0,
    });
  }
  return result;
}

export default function CompanyDashboardPage() {
  const { data: company, isLoading: loadingCompany } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const { data: jobsData, isLoading: loadingJobs } = useQuery({
    queryKey: ["job-openings", "dashboard", company?.id],
    queryFn: () =>
      jobOpeningService.findMany({
        companyId: company?.id,
        limit: 500,
        offset: 0,
      }),
    enabled: !!company?.id,
  });

  const { data: applicationsData, isLoading: loadingApplications } = useQuery({
    queryKey: ["job-applications", "dashboard", company?.id],
    queryFn: () =>
      jobApplicationService.findMany({
        companyId: company?.id,
        limit: 500,
        offset: 0,
      }),
    enabled: !!company?.id,
  });

  const jobs = jobsData?.records ?? [];
  const applications = applicationsData?.records ?? [];
  const totalJobs = jobsData?.meta?.total ?? jobs.length;
  const totalApplications = applicationsData?.meta?.total ?? applications.length;

  const openJobsCount = jobs.filter((j) => j.status === "open").length;
  const draftJobsCount = jobs.filter((j) => j.status === "draft").length;

  const applicationsByStatus = Object.keys(APPLICATION_STATUS_LABEL).map(
    (status) => ({
      name: APPLICATION_STATUS_LABEL[status as JobApplicationStatusValue],
      value: applications.filter((a) => a.status === status).length,
      status,
    })
  ).filter((d) => d.value > 0);

  const pendingStatuses: JobApplicationStatusValue[] = [
    JOB_APPLICATION_STATUS.APPLIED,
    JOB_APPLICATION_STATUS.REVIEWING,
  ];
  const pendingCount = applications.filter((a) =>
    pendingStatuses.includes(a.status)
  ).length;
  const interviewingCount = applications.filter(
    (a) => a.status === JOB_APPLICATION_STATUS.INTERVIEWING
  ).length;
  const hiredCount = applications.filter(
    (a) => a.status === JOB_APPLICATION_STATUS.HIRED
  ).length;

  const last14Days = lastNDays(14);
  applications.forEach((a) => {
    const date = a.createdAt.slice(0, 10);
    const row = last14Days.find((d) => d.date === date);
    if (row) row.count += 1;
  });
  const applicationsLast14Days = last14Days;

  const jobIdToTitleFromJobs: Record<string, string> = {};
  jobs.forEach((j) => {
    jobIdToTitleFromJobs[j.id] = j.title;
  });
  const countByJobId: Record<string, number> = {};
  const jobIdToTitleFromApplications: Record<string, string> = {};
  applications.forEach((a) => {
    countByJobId[a.jobId] = (countByJobId[a.jobId] ?? 0) + 1;
    if (a.jobOpening?.title && !jobIdToTitleFromApplications[a.jobId]) {
      jobIdToTitleFromApplications[a.jobId] = a.jobOpening.title;
    }
  });
  const topJobsByApplications = Object.entries(countByJobId)
    .map(([jobId, count]) => ({
      jobId,
      title:
        jobIdToTitleFromApplications[jobId] ??
        jobIdToTitleFromJobs[jobId] ??
        "Vaga",
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const isLoading = loadingCompany || loadingJobs || loadingApplications;
  const hasCompany = !!company;

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4 space-y-6 sm:space-y-8">
      <div className="min-w-0">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-primary/10 rounded-lg shrink-0">
            <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl lg:text-3xl truncate">
            {hasCompany ? `Olá, ${company.tradeName}!` : "Dashboard"}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Visão geral das vagas e candidaturas da sua empresa.
        </p>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : !hasCompany ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Não foi possível carregar os dados da empresa. Faça login para ver o
            dashboard.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Cards de métricas */}
          <section className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total de vagas"
              value={totalJobs}
              icon={Briefcase}
              href="/company/jobs"
              linkLabel="Ver vagas"
            />
            <StatCard
              title="Vagas abertas"
              value={openJobsCount}
              icon={ClipboardList}
              subtitle={draftJobsCount > 0 ? `${draftJobsCount} em rascunho` : undefined}
            />
            <StatCard
              title="Total de candidaturas"
              value={totalApplications}
              icon={Users}
              href="/company/applications"
              linkLabel="Ver candidaturas"
            />
            <StatCard
              title="Em análise / Entrevista"
              value={pendingCount + interviewingCount}
              icon={FileCheck}
              subtitle="pendentes de decisão"
            />
            <StatCard
              title="Contratações"
              value={hiredCount}
              icon={TrendingUp}
            />
          </section>

          <section className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            {/* Gráfico: Candidaturas por status */}
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">Candidaturas por status</CardTitle>
              </CardHeader>
              <CardContent className="min-w-0">
                {applicationsByStatus.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nenhuma candidatura ainda. As candidaturas aparecerão aqui por
                    status.
                  </p>
                ) : (
                  <div className="h-[240px] sm:h-[280px] min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={applicationsByStatus}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={90}
                          label={({ name, value }) =>
                            `${name} (${value})`
                          }
                        >
                          {applicationsByStatus.map((_, index) => (
                            <Cell
                              key={index}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number | undefined) => [
                            value ?? 0,
                            "Quantidade",
                          ]}
                          contentStyle={{ borderRadius: 8 }}
                        />
                        <Legend
                          layout="horizontal"
                          verticalAlign="bottom"
                          align="center"
                          wrapperStyle={{ paddingTop: 12 }}
                          formatter={(value, entry) => (
                            <span className="text-foreground text-sm">
                              {value}
                              {typeof entry?.payload?.value === "number" && (
                                <> ({entry.payload.value})</>
                              )}
                            </span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Gráfico: Candidaturas nos últimos 14 dias */}
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">
                  Candidaturas nos últimos 14 dias
                </CardTitle>
              </CardHeader>
              <CardContent className="min-w-0">
                <div className="h-[240px] sm:h-[280px] min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={applicationsLast14Days}
                      margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 12 }}
                        className="text-muted-foreground"
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12 }}
                        className="text-muted-foreground"
                      />
                      <Tooltip
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.date
                            ? new Date(payload[0].payload.date).toLocaleDateString(
                                "pt-BR",
                                { day: "2-digit", month: "short", year: "numeric" }
                              )
                            : ""
                        }
                        formatter={(value: number | undefined) => [
                          value ?? 0,
                          "Candidaturas recebidas",
                        ]}
                        contentStyle={{ borderRadius: 8 }}
                      />
                      <Legend
                        layout="horizontal"
                        verticalAlign="bottom"
                        align="center"
                        wrapperStyle={{ paddingTop: 8 }}
                        formatter={() => (
                          <span className="text-foreground text-sm">
                            Candidaturas recebidas
                          </span>
                        )}
                      />
                      <Line
                        type="monotone"
                        dataKey="count"
                        name="Candidaturas recebidas"
                        stroke="var(--primary)"
                        strokeWidth={2}
                        dot={{ fill: "var(--primary)" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Vagas com mais candidaturas + Gráfico de barras por status de vaga */}
          <section className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">
                  Vagas com mais candidaturas
                </CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/company/jobs" className="gap-1">
                    Ver todas
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="min-w-0">
                {topJobsByApplications.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nenhuma candidatura ainda. As vagas com mais candidaturas
                    aparecerão aqui.
                  </p>
                ) : (
                  <div className="h-[220px] sm:h-[240px] min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topJobsByApplications}
                        layout="vertical"
                        margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                          horizontal={false}
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11 }}
                          className="text-muted-foreground"
                        />
                        <YAxis
                          type="category"
                          dataKey="title"
                          width={100}
                          tick={{ fontSize: 11 }}
                          className="text-muted-foreground"
                          tickFormatter={(v) =>
                            v && v.length > 22 ? v.slice(0, 22) + "…" : v ?? ""
                          }
                        />
                        <Tooltip
                          formatter={(value: number | undefined) => [
                            value ?? 0,
                            "Nº de candidaturas",
                          ]}
                          labelFormatter={(_, payload) =>
                            payload?.[0]?.payload?.title ?? ""
                          }
                          contentStyle={{ borderRadius: 8 }}
                        />
                        <Legend
                          layout="horizontal"
                          verticalAlign="bottom"
                          align="center"
                          wrapperStyle={{ paddingTop: 8 }}
                          formatter={() => (
                            <span className="text-foreground text-sm">
                              Nº de candidaturas
                            </span>
                          )}
                        />
                        <Bar
                          dataKey="count"
                          name="Nº de candidaturas"
                          fill="var(--primary)"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Vagas por status (open, draft, closed, on_hold) */}
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">Vagas por status</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/company/jobs" className="gap-1">
                    Gerenciar
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="min-w-0">
                {jobs.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nenhuma vaga cadastrada. Crie sua primeira vaga.
                  </p>
                ) : (
                  <div className="h-[220px] sm:h-[240px] min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={["open", "draft", "closed", "on_hold"].map(
                          (status) => ({
                            status: JOB_STATUS_LABEL[status] ?? status,
                            count: jobs.filter((j) => j.status === status).length,
                          })
                        ).filter((d) => d.count > 0)}
                        margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                        />
                        <XAxis
                          dataKey="status"
                          tick={{ fontSize: 12 }}
                          className="text-muted-foreground"
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12 }}
                          className="text-muted-foreground"
                        />
                        <Tooltip
                          formatter={(value: number | undefined) => [
                            value ?? 0,
                            "Quantidade de vagas",
                          ]}
                          contentStyle={{ borderRadius: 8 }}
                        />
                        <Legend
                          layout="horizontal"
                          verticalAlign="bottom"
                          align="center"
                          wrapperStyle={{ paddingTop: 8 }}
                          formatter={() => (
                            <span className="text-foreground text-sm">
                              Quantidade de vagas
                            </span>
                          )}
                        />
                        <Bar
                          dataKey="count"
                          name="Quantidade de vagas"
                          fill="var(--chart-1)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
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

function DashboardSkeleton() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-28" />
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
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[280px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[280px] w-full" />
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[240px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[240px] w-full" />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
