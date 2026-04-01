"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  studentService,
  type Student,
  type StudentEducation,
  type StudentExperience,
  type StudentSkill,
  type StudentCertification,
  type StudentLanguage,
} from "@/services/student-service";
import { companyService } from "@/services/company-service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Globe,
  GraduationCap,
  Briefcase,
  Award,
  Languages,
  ImageIcon,
  Download,
  ExternalLink,
  Loader2,
  FileText,
  Target,
} from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import { getAccessToken } from "@/lib/auth-store";
import {
  WORK_MODEL_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  EDUCATION_STATUS_OPTIONS,
  SKILL_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  LANGUAGE_PROFICIENCY_OPTIONS,
} from "@/lib/student-form-options";

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function addressLine(s: Student): string {
  const parts = [
    s.addressStreet,
    s.addressNumber,
    s.addressComplement,
    s.addressNeighborhood,
    s.addressCity,
    s.addressState,
    s.addressZipCode,
    s.addressCountry,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function labelFor<T extends { value: string; label: string }>(
  options: T[],
  value: string | null | undefined
): string {
  if (value == null || value === "") return "—";
  return options.find((o) => o.value === value)?.label ?? value;
}

export default function CompanyStudentDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const viewRecorded = useRef(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [exportResumeLoading, setExportResumeLoading] = useState(false);
  const [exportResumeError, setExportResumeError] = useState<string | null>(null);

  const { data: company } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const { data: student, isLoading, error } = useQuery({
    queryKey: ["student", id],
    queryFn: () => studentService.findById(id),
    enabled: !!id,
  });

  useEffect(() => {
    if (!student || !company?.id || viewRecorded.current) return;
    viewRecorded.current = true;
    studentService.addView(id, company.id).catch(() => {});
  }, [student, company?.id, id]);

  async function handleExportResume() {
    if (!student?.resumeUrl) return;
    const pathMatch = student.resumeUrl.match(/\/files\/(.+)$/);
    const path = pathMatch ? pathMatch[1] : null;
    if (!path) {
      setExportResumeError("URL do currículo inválida.");
      return;
    }
    setExportResumeError(null);
    setExportResumeLoading(true);
    try {
      const token = getAccessToken();
      const headers: HeadersInit = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`/api/resume?path=${encodeURIComponent(path)}`, { headers });
      if (!res.ok) throw new Error("Falha ao baixar o currículo");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Curriculo-${(student.fullName || "candidato").replace(/\s+/g, "-")}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportResumeError("Não foi possível exportar o currículo. Tente novamente.");
    } finally {
      setExportResumeLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 space-y-4 sm:space-y-6">
        <Skeleton className="h-9 w-32" />
        <div className="flex gap-4">
          <Skeleton className="h-24 w-24 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="mx-auto w-full max-w-4xl px-3 sm:px-4">
        <Link href="/company/students">
          <Button variant="ghost" size="sm" className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Candidato não encontrado ou você não tem permissão para visualizá-lo.
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasContact =
    student.phoneNumber ||
    student.academicEmail ||
    student.linkedinUrl ||
    student.githubUrl ||
    student.portfolioUrl;

  const hasPreferences =
    (student.targetRoles?.length ?? 0) > 0 ||
    student.salaryExpectationMin != null ||
    (student.workModels?.length ?? 0) > 0 ||
    (student.contractTypes?.length ?? 0) > 0 ||
    student.availableForRelocation != null ||
    student.availabilityToStart != null;

  return (
    <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <Link href="/company/students">
        <Button variant="ghost" size="sm" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </Link>

      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <button
          type="button"
          onClick={() => student.profilePictureUrl && setShowPhotoModal(true)}
          className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted"
        >
          {student.profilePictureUrl ? (
            <img
              src={student.profilePictureUrl}
              alt=""
              className="h-24 w-24 object-cover"
            />
          ) : (
            <User className="h-12 w-12 text-muted-foreground" />
          )}
          {student.profilePictureUrl && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity text-white text-xs">
              Ver foto
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-foreground">{student.fullName}</h1>
          {student.headline && (
            <p className="text-muted-foreground mt-1">{student.headline}</p>
          )}
          {student.mainEducationLevel != null && student.mainEducationLevel !== "" && (
            <p className="text-sm text-muted-foreground mt-0.5">
              {labelFor(EDUCATION_LEVEL_OPTIONS, student.mainEducationLevel)}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleExportResume}
              disabled={exportResumeLoading || !student.resumeUrl}
            >
              {exportResumeLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              {exportResumeLoading ? "Exportando…" : "Exportar currículo"}
            </Button>
            {student.resumeUrl && (
              <a
                href={student.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm hover:bg-muted"
              >
                <Download className="h-4 w-4" />
                Abrir em nova aba
              </a>
            )}
            {exportResumeError && (
              <span className="text-sm text-destructive">{exportResumeError}</span>
            )}
          </div>
        </div>
      </div>

      {/* Contato */}
      {hasContact && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Contato
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {student.phoneNumber && (
              <p className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                {student.phoneNumber}
              </p>
            )}
            {student.academicEmail && (
              <p className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                {student.academicEmail}
              </p>
            )}
            {student.linkedinUrl && (
              <a
                href={student.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Linkedin className="h-4 w-4 shrink-0" />
                LinkedIn
              </a>
            )}
            {student.githubUrl && (
              <a
                href={student.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Github className="h-4 w-4 shrink-0" />
                GitHub
              </a>
            )}
            {student.portfolioUrl && (
              <a
                href={student.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Globe className="h-4 w-4 shrink-0" />
                Portfólio
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sobre */}
      {(student.bio || student.about) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sobre</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm text-muted-foreground">
              {student.bio || student.about}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Objetivos e preferências */}
      {hasPreferences && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" />
              Objetivos e preferências
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {student.targetRoles && student.targetRoles.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                  Cargos de interesse
                </p>
                <div className="flex flex-wrap gap-2">
                  {student.targetRoles.map((role, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-muted px-2 py-1 text-sm text-foreground"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {student.salaryExpectationMin != null && (
              <p className="text-sm">
                <span className="text-muted-foreground">Pretensão salarial mínima:</span>{" "}
                <span className="font-medium">{formatCurrency(student.salaryExpectationMin)}</span>
              </p>
            )}
            {student.workModels && student.workModels.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">Modelos de trabalho:</span>{" "}
                {student.workModels
                  .map((v) => WORK_MODEL_OPTIONS.find((o) => o.value === v)?.label ?? v)
                  .join(", ")}
              </p>
            )}
            {student.contractTypes && student.contractTypes.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">Tipos de contrato:</span>{" "}
                {student.contractTypes
                  .map((v) => CONTRACT_TYPE_OPTIONS.find((o) => o.value === v)?.label ?? v)
                  .join(", ")}
              </p>
            )}
            {student.availableForRelocation != null && (
              <p className="text-sm">
                <span className="text-muted-foreground">Disponível para realocação:</span>{" "}
                {student.availableForRelocation ? "Sim" : "Não"}
              </p>
            )}
            {student.availabilityToStart != null && (
              <p className="text-sm">
                <span className="text-muted-foreground">Disponível para início imediato:</span>{" "}
                {student.availabilityToStart ? "Sim" : "Não"}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Localização */}
      {(student.addressCity || student.addressStreet) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Localização
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{addressLine(student)}</p>
          </CardContent>
        </Card>
      )}

      {/* Formação */}
      {student.educations && student.educations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Formação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {student.educations.map((edu: StudentEducation, i: number) => (
              <div key={i} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <p className="font-medium text-foreground">{edu.institution}</p>
                <p className="text-sm text-muted-foreground">
                  {labelFor(DEGREE_TYPE_OPTIONS, edu.degree)} {edu.fieldOfStudy && `· ${edu.fieldOfStudy}`}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDate(edu.startDate)} – {edu.endDate ? formatDate(edu.endDate) : "Atual"}
                  {edu.status && ` · ${labelFor(EDUCATION_STATUS_OPTIONS, edu.status)}`}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Experiência */}
      {student.experiences && student.experiences.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Experiência
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {student.experiences.map((exp: StudentExperience, i: number) => (
              <div key={i} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <p className="font-medium text-foreground">{exp.position}</p>
                <p className="text-sm text-muted-foreground">{exp.company}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDate(exp.startDate)} – {exp.isCurrentlyWorking ? "Atual" : formatDate(exp.endDate ?? null)}
                </p>
                {exp.description && (
                  <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{exp.description}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Habilidades */}
      {student.skills && student.skills.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Habilidades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {student.skills.map((s: StudentSkill, i: number) => (
                <span
                  key={i}
                  className="rounded-md bg-muted px-2 py-1 text-sm text-foreground"
                >
                  {s.skill?.name ?? s.skillId}
                  {s.level && ` · ${labelFor(SKILL_LEVEL_OPTIONS, s.level)}`}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Certificações */}
      {student.certifications && student.certifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Award className="h-5 w-5" />
              Certificações
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {student.certifications.map((c: StudentCertification, i: number) => (
              <div key={i} className="border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium text-foreground">{c.name}</span>
                  {c.issuingOrganization && (
                    <span className="text-muted-foreground">· {c.issuingOrganization}</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Emissão: {formatDate(c.issueDate)}
                  {c.hasExpiration && c.expirationDate && <> · Validade: {formatDate(c.expirationDate)}</>}
                </p>
                {c.credentialUrl && (
                  <a
                    href={c.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
                  >
                    Ver certificado <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Idiomas */}
      {student.languages && student.languages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Languages className="h-5 w-5" />
              Idiomas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {student.languages.map((l: StudentLanguage, i: number) => (
                <span key={i} className="rounded-md bg-muted px-2 py-1 text-sm">
                  {labelFor(LANGUAGE_OPTIONS, l.language) || l.language}
                  {l.proficiency && ` · ${labelFor(LANGUAGE_PROFICIENCY_OPTIONS, l.proficiency)}`}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={showPhotoModal} onOpenChange={setShowPhotoModal}>
        <DialogContent className="max-w-2xl p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle>Foto do candidato</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6">
            {student.profilePictureUrl ? (
              <img
                src={student.profilePictureUrl}
                alt={`Foto de ${student.fullName}`}
                className="w-full rounded-md border object-contain max-h-[70vh]"
              />
            ) : (
              <div className="flex items-center justify-center h-48 bg-muted rounded-md">
                <ImageIcon className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
