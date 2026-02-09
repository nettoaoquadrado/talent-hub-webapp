"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { GraduationCap, Loader2 } from "lucide-react";

import { setAccessToken } from "@/lib/auth-store";
import { getApiErrorMessage } from "@/services/api";
import { userService } from "@/services/user-service";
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
import { setStudentId } from "@/hooks/use-student-id";

// 1. Schema de Validação (Zod)
const loginSchema = z.object({
  email: z.string().email({ message: "Insira um e-mail válido." }),
  password: z
    .string()
    .min(6, { message: "A senha deve ter no mínimo 6 caracteres." }),
});

// Inferir o tipo do formulário a partir do schema
type LoginFormValues = z.infer<typeof loginSchema>;

export default function StudentLoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  // 2. Setup do React Hook Form
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: LoginFormValues) => {
      return userService.auth({ email: data.email, password: data.password });
    },
    onSuccess: (data) => {
      if (data.user.role === "student") {
        setAccessToken(data.accessToken);
        router.push("/student/dashboard");
      } else {
        setServerError("Acesso permitido apenas para estudantes. Use o portal correto.");
      }
    },
    onError: (error: unknown) => {
      setServerError(getApiErrorMessage(error));
    },
  });

  // Função de submit
  function onSubmit(data: LoginFormValues) {
    setServerError(null);
    mutation.mutate(data);
  }

  return (
    <div className="flex h-screen min-h-0">
      {/* Lado esquerdo: imagem */}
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

      {/* Lado direito: área de login */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-12">
        <Card className="w-full max-w-md border-border shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Talent Hub - Área do Estudante
            </CardTitle>
            <CardDescription>
              Entre com suas credenciais
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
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
                          placeholder="••••••••"
                          {...field}
                          disabled={mutation.isPending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {serverError && (
                  <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md">
                    {serverError}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    "Acessar Portal"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-2 text-center text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary hover:underline">
              Esqueceu sua senha?
            </a>
            <Link
              href="/register/student"
              className="hover:text-primary hover:underline"
            >
              Não tem acesso? Criar conta
            </Link>
            <Link
              href="/login/company"
              className="hover:text-primary hover:underline"
            >
              Sou empresa
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
