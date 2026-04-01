"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import Link from "next/link";
import {
  companyService,
  type CompanyRecord,
  type FindManyCompaniesParams,
} from "@/services/company-service";
import { COMPANY_SIZE_OPTIONS, UF_OPTIONS } from "@/lib/student-form-options";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterSection } from "@/components/listing/filter-section";
import { Building2, MapPin, Briefcase } from "lucide-react";

const defaultParams: FindManyCompaniesParams = {
  limit: 20,
  offset: 0,
};

function sizeLabel(size: string): string {
  return COMPANY_SIZE_OPTIONS.find((o) => o.value === size)?.label ?? size;
}

function locationLabel(company: CompanyRecord): string {
  const parts = [company.locationCity, company.locationState].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

export default function StudentCompaniesPage() {
  const [params, setParams] = useState<FindManyCompaniesParams>(defaultParams);
  const [filterForm, setFilterForm] = useState({
    tradeName: "",
    sector: "",
    size: "",
    locationCity: "",
    locationState: "",
  });
  const [filtersOpen, setFiltersOpen] = useState(true);

  const applyFilters = useCallback(() => {
    setParams({
      ...defaultParams,
      tradeName: filterForm.tradeName.trim() || undefined,
      sector: filterForm.sector.trim() || undefined,
      size: filterForm.size || undefined,
      locationCity: filterForm.locationCity.trim() || undefined,
      locationState: filterForm.locationState.trim() || undefined,
    });
  }, [filterForm]);

  const clearFilters = useCallback(() => {
    setFilterForm({
      tradeName: "",
      sector: "",
      size: "",
      locationCity: "",
      locationState: "",
    });
    setParams(defaultParams);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["companies", "list", params],
    queryFn: () => companyService.findMany(params),
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-4 space-y-4 sm:space-y-6">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Empresas</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Consulte empresas parceiras e veja detalhes para encontrar oportunidades.
        </p>
      </div>

      <FilterSection
        formId="companies-filter-form"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onApply={applyFilters}
        onClear={clearFilters}
      >
        <div className="space-y-2">
          <Label htmlFor="filter-tradeName">Nome fantasia</Label>
          <Input
            id="filter-tradeName"
            placeholder="Ex.: Tech Solutions"
            value={filterForm.tradeName}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, tradeName: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-sector">Setor</Label>
          <Input
            id="filter-sector"
            placeholder="Ex.: Tecnologia"
            value={filterForm.sector}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, sector: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-size">Porte</Label>
          <select
            id="filter-size"
            value={filterForm.size}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, size: e.target.value }))
            }
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Porte da empresa"
          >
            <option value="">Todos</option>
            {COMPANY_SIZE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-locationCity">Cidade</Label>
          <Input
            id="filter-locationCity"
            placeholder="Ex.: São Paulo"
            value={filterForm.locationCity}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, locationCity: e.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-locationState">Estado (UF)</Label>
          <select
            id="filter-locationState"
            value={filterForm.locationState}
            onChange={(e) =>
              setFilterForm((prev) => ({ ...prev, locationState: e.target.value }))
            }
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Estado (UF)"
          >
            <option value="">Todos</option>
            {UF_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </FilterSection>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-12 w-12 rounded-lg" />
                <Skeleton className="h-5 w-3/4 mt-2" />
                <Skeleton className="h-4 w-1/2 mt-1" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !data?.records.length ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma empresa encontrada. Ajuste os filtros e tente novamente.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {data.records.map((company) => (
            <Link key={company.id} href={`/student/companies/${company.id}`}>
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {company.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={company.logoUrl}
                          alt=""
                          width={48}
                          height={48}
                          className="h-12 w-12 object-cover"
                        />
                      ) : (
                        <Building2 className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="line-clamp-2 text-base">
                        {company.tradeName}
                      </CardTitle>
                      {company.sector && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Briefcase className="h-3.5 w-3.5 shrink-0" />
                          {company.sector}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{locationLabel(company)}</span>
                  </div>
                  <p className="text-muted-foreground">
                    {sizeLabel(company.size)}
                  </p>
                  {company.description && (
                    <p className="line-clamp-2 text-muted-foreground pt-1">
                      {company.description}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {data?.meta && data.meta.totalPages > 1 && (
        <p className="text-center text-sm text-muted-foreground">
          Página {data.meta.page} de {data.meta.totalPages} ({data.meta.total}{" "}
          empresas)
        </p>
      )}
    </div>
  );
}
