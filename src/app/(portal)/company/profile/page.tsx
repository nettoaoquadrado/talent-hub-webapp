"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  Mail,
  MapPin,
  Globe,
  ImageIcon,
  Loader2,
} from "lucide-react";

import { getApiErrorMessage } from "@/services/api";
import { companyService, type UpdateCompanyPayload } from "@/services/company-service";
import { onlyDigits } from "@/lib/formatters";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ProfileBasicDataSection } from "./profile-basic-data-section";
import { ProfileContactSection } from "./profile-contact-section";
import { ProfileLinksSection } from "./profile-links-section";
import { ProfileMediaSection } from "./profile-media-section";
import { ProfileAddressSection } from "./profile-address-section";

export type ProfileSectionId =
  | "basic"
  | "contact"
  | "links"
  | "media"
  | "address";

const SECTIONS: { id: ProfileSectionId; label: string; icon: React.ElementType }[] = [
  { id: "basic", label: "Dados gerais", icon: FileText },
  { id: "contact", label: "Contato", icon: Mail },
  { id: "links", label: "Links", icon: Globe },
  { id: "media", label: "Logo e banner", icon: ImageIcon },
  { id: "address", label: "Endereço", icon: MapPin },
];

export default function CompanyProfilePage() {
  const [currentSection, setCurrentSection] = useState<ProfileSectionId>("basic");
  const queryClient = useQueryClient();

  const { data: company, isLoading, error } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateCompanyPayload) => {
      if (!company) throw new Error("Empresa não carregada");
      const merged: UpdateCompanyPayload = {
        corporateName: payload.corporateName ?? company.corporateName,
        tradeName: payload.tradeName ?? company.tradeName,
        cnpj: payload.cnpj ?? (company.cnpj ? onlyDigits(company.cnpj) : undefined),
        description: payload.description !== undefined ? payload.description : (company.description ?? undefined),
        sector: payload.sector !== undefined ? payload.sector : (company.sector ?? undefined),
        size: payload.size ?? company.size,
        foundedYear: payload.foundedYear !== undefined ? payload.foundedYear : (company.foundedYear ?? undefined),
        websiteUrl: payload.websiteUrl !== undefined ? payload.websiteUrl : (company.websiteUrl ?? undefined),
        linkedinUrl: payload.linkedinUrl !== undefined ? payload.linkedinUrl : (company.linkedinUrl ?? undefined),
        logoUrl: payload.logoUrl ?? company.logoUrl ?? undefined,
        contactEmail: payload.contactEmail ?? company.contactEmail,
        contactPhone: payload.contactPhone !== undefined ? payload.contactPhone : (company.contactPhone ?? undefined),
        locationAddress: payload.locationAddress ?? company.locationCity,
        locationCity: payload.locationCity ?? company.locationCity,
        locationState: payload.locationState ?? company.locationState,
        locationZipcode: payload.locationZipcode ?? (company.locationZipcode ?? undefined),
        locationNumber: payload.locationNumber ?? (company.locationNumber ?? undefined),
        locationComplement: payload.locationComplement !== undefined
          ? payload.locationComplement
          : (company.locationComplement ?? undefined),
      };
      return companyService.update(company.id, merged);
    },
    onSuccess: () => {
      toast.success("Dados atualizados com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["company", "me"] });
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

  if (error || !company) {
    return (
      <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 space-y-4">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Dados da empresa</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-destructive">
              Não foi possível carregar os dados da empresa. Verifique se você está logado como empresa.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Dados da empresa</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Preencha as seções do perfil da empresa. Use o menu à esquerda para navegar.
        </p>
      </div>
      <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row">
        <nav
          className="flex shrink-0 flex-row flex-wrap gap-1 lg:flex-col lg:w-56"
          aria-label="Seções do perfil"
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
            <ProfileBasicDataSection
              company={company}
              onSave={(payload) => updateMutation.mutate(payload)}
              isSaving={updateMutation.isPending}
              saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            />
          )}
          {currentSection === "contact" && (
            <ProfileContactSection
              company={company}
              onSave={(payload) => updateMutation.mutate(payload)}
              isSaving={updateMutation.isPending}
              saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            />
          )}
          {currentSection === "links" && (
            <ProfileLinksSection
              company={company}
              onSave={(payload) => updateMutation.mutate(payload)}
              isSaving={updateMutation.isPending}
              saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            />
          )}
          {currentSection === "media" && <ProfileMediaSection company={company} />}
          {currentSection === "address" && (
            <ProfileAddressSection
              company={company}
              onSave={(payload) => updateMutation.mutate(payload)}
              isSaving={updateMutation.isPending}
              saveError={updateMutation.error ? getApiErrorMessage(updateMutation.error) : null}
            />
          )}
        </div>
      </div>
    </div>
  );
}
