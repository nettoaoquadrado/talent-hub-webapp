"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";

import { getApiErrorMessage } from "@/services/api";
import { onlyDigits, formatCnpj, formatPhone } from "@/lib/formatters";
import { formatZipcode, fetchAddressByCep } from "@/lib/viacep";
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
      "locationNeighborhood",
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
      .min(1, { message: "Informe o CNPJ." })
      .max(18)
      .refine(
        (v) => /^\d{14}$/.test(v.replace(/\D/g, "")),
        { message: "CNPJ inválido. Informe 14 dígitos." }
      ),
    size: z.enum(
      ["startup", "small", "medium", "large", "government"],
      { message: "Selecione o porte da empresa." }
    ),
    contactEmail: z.string().email({ message: "Insira um e-mail de contato válido." }),
    contactPhone: z
      .string()
      .min(1, { message: "Informe o telefone." })
      .refine(
        (v) => /^\d{10,11}$/.test(v.replace(/\D/g, "")),
        { message: "Telefone deve ter 10 ou 11 dígitos." }
      ),
    locationZipcode: z
      .string()
      .min(1, { message: "Informe o CEP." })
      .refine(
        (v) => /^\d{8}$/.test(v.replace(/\D/g, "")),
        { message: "CEP inválido. Informe 8 dígitos." }
      ),
    locationAddress: z.string().min(2, { message: "Informe o endereço (rua, etc.)." }),
    locationCity: z.string().min(2, { message: "Informe a cidade." }),
    locationState: z
      .string()
      .length(2, { message: "UF deve ter 2 caracteres." }),
    locationNeighborhood: z.string().min(2, { message: "Informe o bairro." }),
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

const inputClassName = cn(
  "border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none md:text-sm",
  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
  "disabled:opacity-50"
);

export default function CompanyRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [addressFieldsUnlocked, setAddressFieldsUnlocked] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const addressStepSubmittedRef = useRef(false);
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
      locationNeighborhood: "",
      locationNumber: "",
      locationComplement: "",
    },
  });

  const addressFieldNames: (keyof RegisterFormValues)[] = [
    "locationZipcode", "locationAddress", "locationCity", "locationState", "locationNeighborhood", "locationNumber", "locationComplement",
  ];
  useEffect(() => {
    if (step !== 2) return;
    const errs = form.formState.errors;
    const hasAddressErrors = addressFieldNames.some((k) => k in errs);
    if (hasAddressErrors && !addressStepSubmittedRef.current) {
      form.clearErrors(addressFieldNames);
    }
  }, [step, form.formState.errors, form]);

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
        locationNeighborhood: data.locationNeighborhood.trim(),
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
      toast.error(getApiErrorMessage(error));
    },
  });

  async function handleFetchCep() {
    const raw = form.getValues("locationZipcode");
    const cep = raw.replace(/\D/g, "");
    if (cep.length !== 8) {
      toast.error("Informe um CEP com 8 dígitos para buscar.");
      return;
    }
    setCepLoading(true);
    try {
      const addr = await fetchAddressByCep(raw);
      if (addr) {
        form.setValue("locationAddress", addr.street);
        form.setValue("locationCity", addr.city);
        form.setValue("locationState", addr.state.toUpperCase());
        form.setValue("locationNeighborhood", addr.neighborhood);
        setAddressFieldsUnlocked(true);
        toast.success("Endereço preenchido. Confira e informe o número.");
      } else {
        toast.error("CEP não encontrado.");
      }
    } catch {
      toast.error("Não foi possível buscar o CEP. Tente novamente.");
    } finally {
      setCepLoading(false);
    }
  }

  async function goNext() {
    const fields = currentStepConfig.fields as unknown as (keyof RegisterFormValues)[];
    const valid = await form.trigger(fields);
    if (!valid) return;
    if (step === 0) {
      const password = form.getValues("password");
      const confirmPassword = form.getValues("confirmPassword");
      if (password !== confirmPassword) {
        form.setError("confirmPassword", { message: "As senhas não coincidem." });
        return;
      }
    }
    const nextStepIndex = Math.min(step + 1, WIZARD_STEPS.length - 1);
    const nextFields = WIZARD_STEPS[nextStepIndex].fields as unknown as (keyof RegisterFormValues)[];
    form.clearErrors(nextFields);
    setStep(nextStepIndex);
  }

  function goBack() {
    setStep((s) => {
      const next = Math.max(s - 1, 0);
      if (s === 2) addressStepSubmittedRef.current = false;
      return next;
    });
  }

  function onSubmit(data: RegisterFormValues) {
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

      <div className="flex flex-1 flex-col items-center justify-center bg-background p-4 sm:p-6 md:p-12 overflow-y-auto min-w-0">
        <Card className="w-full max-w-md border-border shadow-lg min-w-0">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <Building2 className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              <p className="text-2xl font-bold text-foreground">Talent Hub</p>
              <p className="text-sm text-muted-foreground">Cadastro de empresa</p>
            </CardTitle>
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
                              placeholder="00.000.000/0001-00"
                              disabled={mutation.isPending}
                              maxLength={18}
                              value={field.value ?? ""}
                              onChange={(e) => field.onChange(formatCnpj(e.target.value))}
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
                              placeholder="(00) 0 0000-0000"
                              disabled={mutation.isPending}
                              maxLength={16}
                              value={field.value ?? ""}
                              onChange={(e) => field.onChange(formatPhone(e.target.value))}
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
                      name="locationZipcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CEP</FormLabel>
                          <div className="flex gap-2">
                            <FormControl>
                              <Input
                                placeholder="00000-000"
                                disabled={mutation.isPending}
                                maxLength={9}
                                value={field.value ?? ""}
                                onChange={(e) => field.onChange(formatZipcode(e.target.value))}
                              />
                            </FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={mutation.isPending || cepLoading || (field.value ?? "").replace(/\D/g, "").length !== 8}
                              onClick={handleFetchCep}
                            >
                              {cepLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Search className="h-4 w-4 mr-1.5" />
                                  Buscar
                                </>
                              )}
                            </Button>
                          </div>
                          <FormMessage />
                          {!addressFieldsUnlocked && (
                            <p className="text-xs text-muted-foreground">
                              Busque pelo CEP para preencher o endereço e liberar os demais campos.
                            </p>
                          )}
                        </FormItem>
                      )}
                    />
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
                              disabled={!addressFieldsUnlocked || mutation.isPending}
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
                                disabled={!addressFieldsUnlocked || mutation.isPending}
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
                                disabled={!addressFieldsUnlocked || mutation.isPending}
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
                      name="locationNeighborhood"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bairro</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Bairro"
                              {...field}
                              disabled={!addressFieldsUnlocked || mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                              disabled={!addressFieldsUnlocked || mutation.isPending}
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
                              disabled={!addressFieldsUnlocked || mutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                      onClick={() => {
                        if (step === 2) addressStepSubmittedRef.current = true;
                      }}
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
