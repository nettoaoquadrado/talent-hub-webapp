"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User,
  MapPin,
  Briefcase,
  GraduationCap,
  Sparkles,
  Award,
  Languages,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { studentService } from "@/services/student-service";
import type { UpdateStudentPayload } from "@/services/student-service";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ResumeBasicDataSection } from "./resume-basic-data-section";
import { ResumeAddressSection } from "./resume-address-section";
import { ResumeExperiencesSection } from "./resume-experiences-section";
import { ResumeEducationSection } from "./resume-education-section";
import { ResumeSkillsSection } from "./resume-skills-section";
import { ResumeCertificationsSection } from "./resume-certifications-section";
import { ResumeLanguagesSection } from "./resume-languages-section";
import { ResumePreferencesSection } from "./resume-preferences-section";

export type ResumeSectionId =
  | "basic"
  | "address"
  | "preferences"
  | "experiences"
  | "education"
  | "skills"
  | "certifications"
  | "languages";

const SECTIONS: { id: ResumeSectionId; label: string; icon: React.ElementType }[] = [
  { id: "basic", label: "Dados básicos", icon: User },
  { id: "address", label: "Endereço", icon: MapPin },
  { id: "preferences", label: "Preferências", icon: SlidersHorizontal },
  { id: "experiences", label: "Experiências", icon: Briefcase },
  { id: "education", label: "Educação", icon: GraduationCap },
  { id: "skills", label: "Habilidades", icon: Sparkles },
  { id: "certifications", label: "Certificações e cursos", icon: Award },
  { id: "languages", label: "Línguas", icon: Languages },
];

export default function StudentResumePage() {
  const [currentSection, setCurrentSection] = useState<ResumeSectionId>("basic");
  const queryClient = useQueryClient();

  const { data: student, isLoading, error } = useQuery({
    queryKey: ["user", "student"],
    queryFn: () => studentService.findMe(),
  }); 

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateStudentPayload) => {
      return studentService.update(student?.id ?? "", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "student"] });
      queryClient.invalidateQueries({ queryKey: ["student", "layout"] });
      queryClient.invalidateQueries({ queryKey: ["student", "profile-completation-percentage"] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 space-y-4">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Currículo</h1>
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
    <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Currículo</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Preencha as seções do seu perfil. Use o menu à esquerda para navegar.
        </p>
      </div>
      <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row">
      <nav
        className="flex shrink-0 flex-row flex-wrap gap-1 lg:flex-col lg:w-56"
        aria-label="Seções do currículo"
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            type="button"
            variant={currentSection === id ? "secondary" : "ghost"}
            className={cn(
              "justify-start gap-2 font-normal min-h-[44px] sm:min-h-9",
              currentSection === id && "bg-primary/10 text-primary"
            )}
            onClick={() => setCurrentSection(id)}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Button>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        {currentSection === "basic" && (
          <ResumeBasicDataSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutate(payload)}
            isSaving={updateMutation.isPending}
            saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            queryClient={queryClient}
          />
        )}
        {currentSection === "address" && (
          <ResumeAddressSection
            student={student}
            onSave={(payload: UpdateStudentPayload) => updateMutation.mutate(payload)}
            isSaving={updateMutation.isPending}
            saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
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
