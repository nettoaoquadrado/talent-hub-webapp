import Link from "next/link";
import {
  GraduationCap,
  Building2,
  Briefcase,
  Users,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-foreground"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Briefcase className="h-5 w-5" />
            </div>
            <span className="text-lg">Talent Hub</span>
            <span className="hidden text-sm font-normal text-muted-foreground sm:inline">
              Fatec RP
            </span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login/student">Entrar como estudante</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/login/company">Área da empresa</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register/student">Criar conta</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/60">
          <div className="absolute inset-0 -z-10">
            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: `radial-gradient(circle at 1px 1px, var(--foreground) 1px, transparent 0)`,
                backgroundSize: "40px 40px",
              }}
            />
            <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-primary/5 to-transparent" />
          </div>
          <div className="container px-4 py-20 md:px-6 md:py-28 lg:py-36">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                <Sparkles className="h-4 w-4" />
                Plataforma oficial Fatec Ribeirão Preto
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
                Recrutamento e seleção{" "}
                <span className="text-primary">que conecta</span> talento e
                oportunidade
              </h1>
              <p className="mt-6 text-lg text-muted-foreground md:text-xl">
                O canal direto entre estudantes da Fatec RP e empresas da região.
                Vagas de estágio e emprego, currículos em um só lugar.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" className="min-w-[200px] gap-2" asChild>
                  <Link href="/register/student">
                    Começar como estudante
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="min-w-[200px] gap-2"
                  asChild
                >
                  <Link href="/login/company">
                    Publicar vagas
                    <Building2 className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Quem é para */}
        <section className="border-b border-border/60 py-16 md:py-24">
          <div className="container px-4 md:px-6">
            <h2 className="text-center text-2xl font-bold text-foreground md:text-3xl">
              Para quem é o Talent Hub?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
              Dois lados da mesma ponte: quem busca e quem contrata.
            </p>
            <div className="mx-auto mt-12 grid max-w-4xl gap-8 md:grid-cols-2">
              <Link
                href="/login/student"
                className="group flex flex-col rounded-2xl border border-border bg-card p-8 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-foreground">
                  Estudantes
                </h3>
                <p className="mt-2 text-muted-foreground">
                  Cadastre seu currículo, veja vagas de estágio e emprego e
                  candidate-se com um clique. Tudo integrado à sua jornada na
                  Fatec RP.
                </p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Acessar área do estudante
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
              <Link
                href="/login/company"
                className="group flex flex-col rounded-2xl border border-border bg-card p-8 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition-colors group-hover:bg-secondary/80">
                  <Building2 className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-foreground">
                  Empresas
                </h3>
                <p className="mt-2 text-muted-foreground">
                  Publique vagas, receba candidaturas e encontre perfis alinhados
                  aos cursos da Fatec RP. Recrutamento simplificado e focado em
                  talento local.
                </p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Acessar área da empresa
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* Destaque rápido */}
        <section className="border-b border-border/60 bg-secondary/30 py-16 md:py-20">
          <div className="container px-4 md:px-6">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 rounded-2xl border border-border bg-card p-8 text-center shadow-sm md:flex-row md:gap-10 md:text-left">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Users className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-foreground">
                  Uma plataforma, toda a Fatec RP
                </h3>
                <p className="mt-2 text-muted-foreground">
                  Vagas cuidadas e candidatos da nossa comunidade. Menos ruído,
                  mais match.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <Button asChild>
                  <Link href="/register/student">Criar conta</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/login/student">Já tenho conta</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="py-16 md:py-24">
          <div className="container px-4 md:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">
                Pronto para começar?
              </h2>
              <p className="mt-3 text-muted-foreground">
                Entre na plataforma e dê o próximo passo na sua carreira ou na
                sua contratação.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Button size="lg" asChild>
                  <Link href="/login/student">Entrar como estudante</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/login/company">Entrar como empresa</Link>
                </Button>
                <Button size="lg" variant="secondary" asChild>
                  <Link href="/register/student">Criar conta de estudante</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 py-8">
        <div className="container flex flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Briefcase className="h-4 w-4" />
            <span className="text-sm font-medium">Talent Hub · Fatec RP</span>
          </div>
          <nav className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/login/student" className="hover:text-foreground">
              Área do estudante
            </Link>
            <Link href="/login/company" className="hover:text-foreground">
              Área da empresa
            </Link>
            <Link href="/register/student" className="hover:text-foreground">
              Criar conta
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
