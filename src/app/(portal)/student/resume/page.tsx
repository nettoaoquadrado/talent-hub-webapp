"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Briefcase,
  GraduationCap,
  Sparkles,
  Award,
  Languages,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { getStudentId } from "@/hooks/use-student-id";
import { studentService } from "@/services/student-service";
import type { Student, UpdateStudentPayload } from "@/services/student-service";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ResumeBasicDataSection } from "./resume-basic-data-section";
import { ResumeExperiencesSection } from "./resume-experiences-section";
import { ResumeEducationSection } from "./resume-education-section";
import { ResumeSkillsSection } from "./resume-skills-section";
import { ResumeCertificationsSection } from "./resume-certifications-section";
import { ResumeLanguagesSection } from "./resume-languages-section";
import { ResumePreferencesSection } from "./resume-preferences-section";
import { getUserId } from "@/lib/auth-store";

export type ResumeSectionId =
  | "basic"
  | "preferences"
  | "experiences"
  | "education"
  | "skills"
  | "certifications"
  | "languages";

const SECTIONS: { id: ResumeSectionId; label: string; icon: React.ElementType }[] = [
  { id: "basic", label: "Dados básicos", icon: User },
  { id: "preferences", label: "Preferências", icon: SlidersHorizontal },
  { id: "experiences", label: "Experiências", icon: Briefcase },
  { id: "education", label: "Educação", icon: GraduationCap },
  { id: "skills", label: "Habilidades", icon: Sparkles },
  { id: "certifications", label: "Certificações e cursos", icon: Award },
  { id: "languages", label: "Línguas", icon: Languages },
];

export default function StudentResumePage() {
  const userId = getUserId();
  const [currentSection, setCurrentSection] = useState<ResumeSectionId>("basic");
  const queryClient = useQueryClient();

  const { data: student, isLoading, error } = useQuery({
    queryKey: ["user", "student", userId],
    queryFn: () => studentService.findByUserId(userId ?? ""),
    enabled: !!userId,
  }); 

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateStudentPayload) => {
      return studentService.update(student?.id ?? "", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "student", userId] });
      queryClient.invalidateQueries({ queryKey: ["student", "layout", userId] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  if (!userId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Currículo</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              Não foi possível carregar seu perfil. Faça login ou complete seu cadastro
              para editar seu currículo.
            </p>
            <Button asChild className="mt-4">
              <a href="/login/student">Ir para o login</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Currículo</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-destructive">
              {error ? getApiErrorMessage(error) : "Perfil não encontrado."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Currículo</h1>
        <p className="text-muted-foreground">
          Preencha as seções do seu perfil. Use o menu à esquerda para navegar.
        </p>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row">
      {/* Menu esquerdo: labels das seções empilhados em coluna */}
      <nav
        className="flex shrink-0 flex-col gap-1 lg:w-56"
        aria-label="Seções do currículo"
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            type="button"
            variant={currentSection === id ? "secondary" : "ghost"}
            className={cn(
              "justify-start gap-2 font-normal",
              currentSection === id && "bg-primary/10 text-primary"
            )}
            onClick={() => setCurrentSection(id)}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Button>
        ))}
      </nav>

      {/* Área de preenchimento à direita */}
      <div className="min-w-0 flex-1">
        {currentSection === "basic" && (
          <ResumeBasicDataSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutate(payload)}
            isSaving={updateMutation.isPending}
            saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            queryClient={queryClient}
            userId={userId}
          />
        )}
        {currentSection === "preferences" && (
          <ResumePreferencesSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutate(payload)}
            isSaving={updateMutation.isPending}
            saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
          />
        )}
        {currentSection === "experiences" && (
          <ResumeExperiencesSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutateAsync(payload).then(() => {})}
            isSaving={updateMutation.isPending}
          />
        )}
        {currentSection === "education" && (
          <ResumeEducationSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutateAsync(payload).then(() => {})}
            isSaving={updateMutation.isPending}
          />
        )}
        {currentSection === "skills" && (
          <ResumeSkillsSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutateAsync(payload).then(() => {})}
            isSaving={updateMutation.isPending}
          />
        )}
        {currentSection === "certifications" && (
          <ResumeCertificationsSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutateAsync(payload).then(() => {})}
            isSaving={updateMutation.isPending}
          />
        )}
        {currentSection === "languages" && (
          <ResumeLanguagesSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutateAsync(payload).then(() => {})}
            isSaving={updateMutation.isPending}
          />
        )}
      </div>
      </div>
    </div>
  );
}
