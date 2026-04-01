"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Briefcase, Loader2 } from "lucide-react";
import { jobOpeningService } from "@/services/job-opening-service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { JobFormWizard } from "../../job-form-wizard";
import { jobToFormValues, buildUpdatePayload } from "../../job-form-schema";

export default function EditJobPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const queryClient = useQueryClient();

  const { data: job, isLoading, isError, error } = useQuery({
    queryKey: ["job-openings", id],
    queryFn: () => jobOpeningService.findById(id),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: ReturnType<typeof buildUpdatePayload>) =>
      jobOpeningService.update(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["job-openings"] });
      queryClient.invalidateQueries({ queryKey: ["job-openings", data.id] });
      toast.success("Vaga atualizada com sucesso.");
      router.push(`/company/jobs/${data.id}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (!id) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4">
        <p className="text-muted-foreground">ID da vaga não encontrado.</p>
        <Button variant="outline" asChild>
          <Link href="/company/jobs">Voltar para vagas</Link>
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 flex flex-col items-center justify-center gap-4 py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Carregando vaga...</p>
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 space-y-4">
        <p className="text-destructive">
          {error instanceof Error ? error.message : "Não foi possível carregar a vaga."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/company/jobs">Voltar para vagas</Link>
        </Button>
      </div>
    );
  }

  const initialValues = jobToFormValues(job);

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4">
      <div className="mb-4 sm:mb-6 flex flex-wrap items-center gap-2 sm:gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/company/jobs/${id}`} title="Voltar para a vaga">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Briefcase className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Editar vaga</h1>
            <p className="text-sm text-muted-foreground">
              {job.title}
            </p>
          </div>
        </div>
      </div>

      <JobFormWizard
        key={job.id}
        initialValues={initialValues}
        onSubmit={(values) => updateMutation.mutate(buildUpdatePayload(values))}
        mode="edit"
        isSubmitting={updateMutation.isPending}
        cancelHref={`/company/jobs/${id}`}
      />
    </div>
  );
}
