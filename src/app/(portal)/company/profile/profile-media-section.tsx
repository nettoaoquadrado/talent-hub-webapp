"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, Eye } from "lucide-react";
import type { CompanyRecord } from "@/services/company-service";
import { companyService } from "@/services/company-service";
import { getApiErrorMessage } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export function ProfileMediaSection({ company }: { company: CompanyRecord }) {
  const queryClient = useQueryClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);

  const logoMutation = useMutation({
    mutationFn: (file: File) => companyService.uploadLogo(company.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company", "me"] });
      setUploadError(null);
      toast.success("Logo atualizado.");
    },
    onError: (error: unknown) => {
      setUploadError(getApiErrorMessage(error));
    },
  });

  const bannerMutation = useMutation({
    mutationFn: (file: File) => companyService.uploadBanner(company.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company", "me"] });
      setUploadError(null);
      toast.success("Banner atualizado.");
    },
    onError: (error: unknown) => {
      setUploadError(getApiErrorMessage(error));
    },
  });

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const valid = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type);
    if (!valid) {
      setUploadError("Selecione uma imagem (JPEG, PNG, WebP ou GIF).");
      return;
    }
    logoMutation.mutate(file);
    e.target.value = "";
  }

  function handleBannerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const valid = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type);
    if (!valid) {
      setUploadError("Selecione uma imagem (JPEG, PNG, WebP ou GIF).");
      return;
    }
    bannerMutation.mutate(file);
    e.target.value = "";
  }

  const isUploading = logoMutation.isPending || bannerMutation.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logo e banner</CardTitle>
        <p className="text-sm text-muted-foreground">
          Imagens que representam a empresa no perfil e nas vagas.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={logoInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          onChange={handleLogoChange}
          disabled={isUploading}
        />
        <input
          ref={bannerInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          onChange={handleBannerChange}
          disabled={isUploading}
        />
        <div className="flex flex-wrap gap-8">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Logo</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => logoInputRef.current?.click()}
              disabled={isUploading}
              className="w-full justify-start gap-1.5"
            >
              {logoMutation.isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 shrink-0" />
              )}
              Enviar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-1.5"
              onClick={() => setShowLogoModal(true)}
              disabled={!company.logoUrl}
            >
              <Eye className="h-4 w-4 shrink-0" />
              Visualizar
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Banner</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => bannerInputRef.current?.click()}
              disabled={isUploading}
              className="w-full justify-start gap-1.5"
            >
              {bannerMutation.isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 shrink-0" />
              )}
              Enviar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-1.5"
              onClick={() => setShowBannerModal(true)}
              disabled={!company.bannerUrl}
            >
              <Eye className="h-4 w-4 shrink-0" />
              Visualizar
            </Button>
          </div>
        </div>

        <Dialog open={showLogoModal} onOpenChange={setShowLogoModal}>
          <DialogContent className="max-w-2xl p-0">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle>Logo da empresa</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-6">
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt="Logo da empresa"
                  className="w-full rounded-md border object-contain max-h-[70vh]"
                />
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum logo enviado.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showBannerModal} onOpenChange={setShowBannerModal}>
          <DialogContent className="max-w-2xl p-0">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle>Banner da empresa</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-6">
              {company.bannerUrl ? (
                <img
                  src={company.bannerUrl}
                  alt="Banner da empresa"
                  className="w-full rounded-md border object-contain max-h-[70vh]"
                />
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum banner enviado.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {uploadError && (
          <p className="text-sm text-destructive">{uploadError}</p>
        )}
      </CardContent>
    </Card>
  );
}
