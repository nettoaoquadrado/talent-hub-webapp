"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, ImagePlus, Loader2, Eye } from "lucide-react";
import type { Student, UpdateStudentPayload } from "@/services/student-service";
import { studentService } from "@/services/student-service";
import { getApiErrorMessage } from "@/services/api";
import { getAccessToken } from "@/lib/auth-store";
import { formatPhone, parsePhone } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  GENDER_OPTIONS,
  RACE_OPTIONS,
  GENDER_EXPRESSION_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
} from "@/lib/student-form-options";
import { cn } from "@/lib/utils";

const basicDataSchema = z.object({
  fullName: z.string().min(1, "Obrigatório"),
  birthDate: z.string().min(1, "Obrigatório"),
  phoneNumber: z.string().optional(),
  headline: z.string().optional(),
  bio: z.string().optional(),
  about: z.string().optional(),
  gender: z.string().optional(),
  race: z.string().optional(),
  genderExpression: z.string().optional(),
  mainEducationLevel: z.string().optional(),
  linkedinUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  githubUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  portfolioUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  isCurrentlyWorking: z.boolean().optional(),
});

type BasicDataFormValues = z.infer<typeof basicDataSchema>;

function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "Selecione",
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ResumeBasicDataSection({
  student,
  onSave,
  isSaving,
  saveError,
  queryClient,
}: {
  student: Student;
  onSave: (payload: UpdateStudentPayload) => void;
  isSaving: boolean;
  saveError: string | null;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showResumePreview, setShowResumePreview] = useState(false);
  const [resumeBlobUrl, setResumeBlobUrl] = useState<string | null>(null);
  const [resumeLoadError, setResumeLoadError] = useState<string | null>(null);
  const [showPicturePreview, setShowPicturePreview] = useState(false);

  const resumeMutation = useMutation({
    mutationFn: (file: File) => studentService.addResume(student.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "student"] });
      queryClient.invalidateQueries({ queryKey: ["student", "layout"] });
      setUploadError(null);
    },
    onError: (err) => setUploadError(getApiErrorMessage(err)),
  });

  const pictureMutation = useMutation({
    mutationFn: (file: File) => studentService.addProfilePicture(student.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "student"] });
      queryClient.invalidateQueries({ queryKey: ["student", "layout"] });
      setUploadError(null);
    },
    onError: (err) => setUploadError(getApiErrorMessage(err)),
  });

  function handleResumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadError("Selecione um arquivo PDF.");
      return;
    }
    resumeMutation.mutate(file);
    e.target.value = "";
  }

  function handlePictureChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const valid = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type);
    if (!valid) {
      setUploadError("Selecione uma imagem (JPEG, PNG, WebP ou GIF).");
      return;
    }
    pictureMutation.mutate(file);
    e.target.value = "";
  }

  const isUploading = resumeMutation.isPending || pictureMutation.isPending;

  useEffect(() => {
    if (!showResumePreview || !student.resumeUrl) {
      setResumeBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setResumeLoadError(null);
      return;
    }
    setResumeLoadError(null);
    let cancelled = false;
    const url = student.resumeUrl;
    const pathMatch = url.match(/\/files\/(.+)$/);
    const path = pathMatch ? pathMatch[1] : null;
    if (!path) {
      setResumeLoadError("URL do currículo inválida.");
      return;
    }
    const token = getAccessToken();
    const headers: HeadersInit = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    fetch(`/api/resume?path=${encodeURIComponent(path)}`, { headers })
      .then((r) => {
        if (!r.ok) throw new Error("Falha ao carregar");
        return r.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        setResumeBlobUrl(URL.createObjectURL(blob));
      })
      .catch(() => {
        if (!cancelled) setResumeLoadError("Não foi possível carregar o PDF.");
      });
    return () => {
      cancelled = true;
      setResumeBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [showResumePreview, student.resumeUrl]);

  const form = useForm<BasicDataFormValues>({
    resolver: zodResolver(basicDataSchema),
    defaultValues: {
      fullName: "",
      birthDate: "",
      phoneNumber: "",
      headline: "",
      bio: "",
      about: "",
      gender: "",
      race: "",
      genderExpression: "",
      mainEducationLevel: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
      isCurrentlyWorking: undefined,
    },
  });

  useEffect(() => {
    if (!student) return;
    form.reset({
      fullName: student.fullName ?? "",
      birthDate: student.birthDate ? String(student.birthDate).slice(0, 10) : "",
      phoneNumber: student.phoneNumber ?? "",
      headline: student.headline ?? "",
      bio: student.bio ?? "",
      about: student.about ?? "",
      gender: student.gender ?? "",
      race: student.race ?? "",
      genderExpression: student.genderExpression ?? "",
      mainEducationLevel: student.mainEducationLevel ?? "",
      linkedinUrl: student.linkedinUrl ?? "",
      githubUrl: student.githubUrl ?? "",
      portfolioUrl: student.portfolioUrl ?? "",
      isCurrentlyWorking: student.isCurrentlyWorking ?? undefined,
    });
  }, [student, form]);

  function onSubmit(values: BasicDataFormValues) {
    const payload: UpdateStudentPayload = {
      fullName: values.fullName,
      enrollmentNumber: student.enrollmentNumber,
      birthDate: values.birthDate,
      phoneNumber: values.phoneNumber || null,
      headline: values.headline || null,
      bio: values.bio || null,
      about: values.about || null,
      gender: values.gender || null,
      race: values.race || null,
      genderExpression: values.genderExpression || null,
      mainEducationLevel: values.mainEducationLevel || null,
      linkedinUrl: values.linkedinUrl || null,
      githubUrl: values.githubUrl || null,
      portfolioUrl: values.portfolioUrl || null,
      isCurrentlyWorking: values.isCurrentlyWorking ?? null,
    };
    onSave(payload);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dados básicos</CardTitle>
        <p className="text-sm text-muted-foreground">
          Informações essenciais do seu perfil profissional.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-lg border bg-muted/30 p-4">
          <input
            ref={resumeInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={handleResumeChange}
            disabled={isUploading}
          />
          <input
            ref={pictureInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handlePictureChange}
            disabled={isUploading}
          />
          <div className="flex flex-wrap gap-8">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Currículo</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => resumeInputRef.current?.click()}
                disabled={isUploading}
                className="w-full justify-start gap-1.5"
              >
                {resumeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0" />
                )}
                Enviar
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-start gap-1.5"
                onClick={() => setShowResumePreview(true)}
                disabled={!student.resumeUrl}
              >
                <Eye className="h-4 w-4 shrink-0" />
                Visualizar
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Foto de perfil</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => pictureInputRef.current?.click()}
                disabled={isUploading}
                className="w-full justify-start gap-1.5"
              >
                {pictureMutation.isPending ? (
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
                onClick={() => setShowPicturePreview(true)}
                disabled={!student.profilePictureUrl}
              >
                <Eye className="h-4 w-4 shrink-0" />
                Visualizar
              </Button>
            </div>
          </div>
          {uploadError && (
            <p className="mt-2 text-sm text-destructive">{uploadError}</p>
          )}
        </div>

        <Dialog open={showResumePreview} onOpenChange={setShowResumePreview}>
          <DialogContent className="w-[95vw] max-w-none max-h-[90vh] h-[90vh] flex flex-col p-0">
            <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
              <DialogTitle>Currículo (PDF)</DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0 px-6 pb-6 flex flex-col">
              {resumeLoadError && (
                <p className="mb-2 text-sm text-destructive">{resumeLoadError}</p>
              )}
              {resumeBlobUrl ? (
                <iframe
                  src={resumeBlobUrl}
                  title="Currículo em PDF"
                  className="w-full flex-1 min-h-0 rounded-md border bg-muted"
                />
              ) : !resumeLoadError ? (
                <div className="flex flex-1 min-h-0 items-center justify-center rounded-md border bg-muted">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : null}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showPicturePreview} onOpenChange={setShowPicturePreview}>
          <DialogContent className="max-w-2xl p-0">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle>Foto de perfil</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-6">
              <img
                src={student.profilePictureUrl ?? ""}
                alt="Foto de perfil"
                className="w-full rounded-md border object-contain max-h-[70vh]"
              />
            </div>
          </DialogContent>
        </Dialog>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome completo *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Seu nome completo" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="birthDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de nascimento *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} required />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Celular</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="(16) 9 8147-7900"
                        value={formatPhone(field.value ?? "")}
                        onChange={(e) => {
                          const digits = parsePhone(e.target.value);
                          field.onChange(digits);
                        }}
                        onBlur={field.onBlur}
                        maxLength={18}
                        inputMode="numeric"
                        autoComplete="tel"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mainEducationLevel"
                render={({ field }) => (
                  <FormItem>
                    <SelectField
                      label="Nível de formação"
                      value={field.value ?? ""}
                      options={EDUCATION_LEVEL_OPTIONS}
                      onChange={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <SelectField
                      label="Identidade de gênero"
                      value={field.value ?? ""}
                      options={GENDER_OPTIONS}
                      onChange={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="race"
                render={({ field }) => (
                  <FormItem>
                    <SelectField
                      label="Raça/Cor"
                      value={field.value ?? ""}
                      options={RACE_OPTIONS}
                      onChange={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="genderExpression"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <SelectField
                    label="Expressão de gênero"
                    value={field.value ?? ""}
                    options={GENDER_EXPRESSION_OPTIONS}
                    onChange={field.onChange}
                  />
                  <p className="text-xs text-muted-foreground">
                    Como você se apresenta no dia a dia.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="headline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Headline</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Ex.: Desenvolvedor Full Stack" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bio</FormLabel>
                  <FormControl>
                    <textarea
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      {...field}
                      placeholder="Breve descrição profissional"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="about"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sobre</FormLabel>
                  <FormControl>
                    <textarea
                      className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      {...field}
                      placeholder="Conte mais sobre você"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="linkedinUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>LinkedIn</FormLabel>
                    <FormControl>
                      <Input type="url" {...field} placeholder="https://linkedin.com/in/..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="githubUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>GitHub</FormLabel>
                    <FormControl>
                      <Input type="url" {...field} placeholder="https://github.com/..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="portfolioUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Portfólio</FormLabel>
                  <FormControl>
                    <Input type="url" {...field} placeholder="https://..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-wrap gap-6">
              <FormField
                control={form.control}
                name="isCurrentlyWorking"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value ?? false}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">Estou trabalhando atualmente</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar dados básicos"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
