"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Building2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { getApiErrorMessage } from "@/services/api";
import { companyService, type CreateCompanyPayload } from "@/services/company-service";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const COMPANY_SIZES = [
  { value: "startup", label: "Startup" },
  { value: "small", label: "Pequena (1-50 funcionários)" },
  { value: "medium", label: "Média (51-500 funcionários)" },
  { value: "large", label: "Grande (501+ funcionários)" },
  { value: "government", label: "Setor público" },
] as const;

const WIZARD_STEPS = [
  { id: 0, title: "Acesso", fields: ["email", "password", "confirmPassword"] as const },
  {
    id: 1,
    title: "Dados da empresa",
    fields: [
      "corporateName",
      "tradeName",
      "cnpj",
      "size",
      "contactEmail",
      "contactPhone",
    ] as const,
  },
  {
    id: 2,
    title: "Endereço",
    fields: [
      "locationAddress",
      "locationZipcode",
      "locationCity",
      "locationState",
      "locationNumber",
      "locationComplement",
    ] as const,
  },
] as const;

const registerSchema = z
  .object({
    email: z.string().email({ message: "Insira um e-mail válido." }),
    password: z
      .string()
      .min(6, { message: "A senha deve ter no mínimo 6 caracteres." }),
    confirmPassword: z.string().min(1, { message: "Confirme a senha." }),
    corporateName: z
      .string()
      .min(2, { message: "Informe a razão social." }),
    tradeName: z
      .string()
      .min(2, { message: "Informe o nome fantasia." }),
    cnpj: z
      .string()
      .min(14, { message: "CNPJ deve ter 14 dígitos." })
      .max(18)
      .refine(
        (v) => /^\d{14}$/.test(v.replace(/\D/g, "")),
        { message: "CNPJ inválido. Use apenas números (14 dígitos)." }
      ),
    size: z.enum(
      ["startup", "small", "medium", "large", "government"],
      { message: "Selecione o porte da empresa." }
    ),
    contactEmail: z.string().email({ message: "Insira um e-mail de contato válido." }),
    contactPhone: z
      .string()
      .min(10, { message: "Telefone deve ter 10 ou 11 dígitos." })
      .refine(
        (v) => /^\d{10,11}$/.test(v.replace(/\D/g, "")),
        { message: "Use apenas números (10 ou 11 dígitos)." }
      ),
    locationZipcode: z
      .string()
      .min(8, { message: "CEP deve ter 8 dígitos." })
      .refine(
        (v) => /^\d{8}$/.test(v.replace(/\D/g, "")),
        { message: "CEP inválido. Use apenas números (8 dígitos)." }
      ),
    locationAddress: z.string().min(2, { message: "Informe o endereço (rua, etc.)." }),
    locationCity: z.string().min(2, { message: "Informe a cidade." }),
    locationState: z
      .string()
      .length(2, { message: "UF deve ter 2 caracteres." }),
    locationNumber: z
      .string()
      .min(1, { message: "Informe o número." })
      .refine(
        (v) => /^\d+$/.test(v.trim()),
        { message: "Informe apenas números para o número do endereço." }
      ),
    locationComplement: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

const inputClassName = cn(
  "border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none md:text-sm",
  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
  "disabled:opacity-50"
);

export default function CompanyRegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const currentStepConfig = WIZARD_STEPS[step];
  const isFirstStep = step === 0;
  const isLastStep = step === WIZARD_STEPS.length - 1;

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      corporateName: "",
      tradeName: "",
      cnpj: "",
      size: undefined,
      contactEmail: "",
      contactPhone: "",
      locationAddress: "",
      locationZipcode: "",
      locationCity: "",
      locationState: "",
      locationNumber: "",
      locationComplement: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: RegisterFormValues) => {
      const payload: CreateCompanyPayload = {
        user: {
          email: data.email,
          password: data.password,
        },
        corporateName: data.corporateName.trim(),
        tradeName: data.tradeName.trim(),
        cnpj: onlyDigits(data.cnpj),
        size: data.size,
        contactEmail: data.contactEmail.trim(),
        contactPhone: onlyDigits(data.contactPhone) || null,
        locationAddress: data.locationAddress.trim(),
        locationCity: data.locationCity.trim(),
        locationState: data.locationState.trim().toUpperCase(),
        locationZipcode: onlyDigits(data.locationZipcode),
        locationNumber: parseInt(data.locationNumber.trim(), 10),
        locationComplement: data.locationComplement?.trim() || null,
      };
      return companyService.create(payload);
    },
    onSuccess: () => {
      router.push("/login/company?registered=1");
    },
    onError: (error: unknown) => {
      setServerError(getApiErrorMessage(error));
    },
  });

  async function goNext() {
    setServerError(null);
    const fields = currentStepConfig.fields as unknown as (keyof RegisterFormValues)[];
    const valid = await form.trigger(fields);
    if (valid) setStep((s) => Math.min(s + 1, WIZARD_STEPS.length - 1));
  }

  function goBack() {
    setServerError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  function onSubmit(data: RegisterFormValues) {
    setServerError(null);
    mutation.mutate(data);
  }

  return (
    <div className="flex h-screen min-h-0">
      <div
        className="hidden md:block md:w-1/2 relative bg-secondary shrink-0"
        style={{
          backgroundImage: "url(/login-banner.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-primary/20" aria-hidden />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-12 overflow-y-auto">
        <Card className="w-full max-w-md border-border shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <Building2 className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Talent Hub — Cadastro de empresa
            </CardTitle>
            <CardDescription>
              Etapa {step + 1} de {WIZARD_STEPS.length}: {currentStepConfig.title}
            </CardDescription>
            {/* Indicador de etapas */}
            <div className="flex justify-center gap-2 pt-2">
              {WIZARD_STEPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(i)}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    i === step
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  )}
                  aria-label={`Ir para etapa ${i + 1}: ${s.title}`}
                />
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col"
                style={{ gap: "1rem" }}
              >
                {/* Etapa 0: Acesso */}
                {step === 0 && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>E-mail</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="seu@email.com"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Senha</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Mínimo 6 caracteres"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirmar senha</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Repita a senha"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Etapa 1: Dados da empresa */}
                {step === 1 && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="corporateName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Razão social</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nome legal da empresa"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tradeName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nome fantasia</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nome de divulgação"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="cnpj"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CNPJ</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Apenas números (14 dígitos)"
                              {...field}
                              disabled={mutation.isPending}
                              maxLength={18}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="size"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Porte da empresa</FormLabel>
                          <FormControl>
                            <select
                              className={inputClassName}
                              {...field}
                              disabled={mutation.isPending}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(e.target.value || undefined)
                              }
                            >
                              <option value="">Selecione</option>
                              {COMPANY_SIZES.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="contactEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>E-mail de contato</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="contato@empresa.com"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="contactPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telefone</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Apenas números (10 ou 11 dígitos)"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Etapa 2: Endereço */}
                {step === 2 && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="locationAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Endereço</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Rua, avenida, etc."
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="locationZipcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CEP</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="8 dígitos"
                              {...field}
                              disabled={mutation.isPending}
                              maxLength={9}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <FormField
                        control={form.control}
                        name="locationCity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cidade</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Cidade"
                                {...field}
                                disabled={mutation.isPending}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="locationState"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>UF</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="UF"
                                {...field}
                                disabled={mutation.isPending}
                                maxLength={2}
                                className="uppercase"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="locationNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Número"
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="locationComplement"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Complemento (opcional)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Sala, andar, etc."
                              {...field}
                              disabled={mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {serverError && (
                  <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md">
                    {serverError}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  {!isFirstStep && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={goBack}
                      disabled={mutation.isPending}
                      className="shrink-0"
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Voltar
                    </Button>
                  )}
                  {!isLastStep ? (
                    <Button
                      type="button"
                      onClick={goNext}
                      disabled={mutation.isPending}
                      className={isFirstStep ? "w-full" : "flex-1"}
                    >
                      Próximo
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={mutation.isPending}
                      className="flex-1"
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Cadastrando...
                        </>
                      ) : (
                        "Cadastrar empresa"
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-2 text-center text-sm text-muted-foreground">
            <Link
              href="/login/company"
              className="hover:text-primary hover:underline"
            >
              Já tem conta? Entrar
            </Link>
            <Link
              href="/login/student"
              className="hover:text-primary hover:underline"
            >
              Sou estudante
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
