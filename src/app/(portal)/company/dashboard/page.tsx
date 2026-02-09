import { Building2 } from "lucide-react";

export default function CompanyDashboardPage() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Portal da Empresa</h1>
        </div>
        <p className="text-muted-foreground">
          Bem-vindo ao portal da empresa. Aqui você poderá gerenciar vagas e candidaturas.
        </p>
      </div>
    </div>
  );
}
