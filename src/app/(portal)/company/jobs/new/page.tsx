"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Briefcase } from "lucide-react";
import { companyService } from "@/services/company-service";
import { jobOpeningService } from "@/services/job-opening-service";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { JobFormWizard } from "../job-form-wizard";
import { defaultFormValues, buildCreatePayload } from "../job-form-schema";
import type { CreateJobOpeningPayload } from "@/services/job-opening-service";

export default function NewJobPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: company } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateJobOpeningPayload) =>
      jobOpeningService.create(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["job-openings"] });
      toast.success("Vaga criada com sucesso.");
      router.push(`/company/jobs/${data.id}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function onSubmit(values: Parameters<typeof buildCreatePayload>[0]) {
    if (!company?.id) return;
    createMutation.mutate(buildCreatePayload(values, company.id));
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/company/jobs" title="Voltar para vagas">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Briefcase className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Nova vaga</h1>
            <p className="text-sm text-muted-foreground">
              Preencha os dados da vaga para publicar.
            </p>
          </div>
        </div>
      </div>

      <JobFormWizard
        key="new"
        initialValues={defaultFormValues}
        onSubmit={onSubmit}
        mode="create"
        isSubmitting={createMutation.isPending}
        cancelHref="/company/jobs"
      />
    </div>
  );
}
