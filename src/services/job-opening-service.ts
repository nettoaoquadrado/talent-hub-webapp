import { api } from "./api";

export interface JobOpeningCompany {
  id: string;
  tradeName?: string;
  corporateName?: string;
  logoUrl?: string | null;
  sector?: string;
  size?: string;
}

export interface JobOpeningLocation {
  city?: string;
  state?: string;
  country?: string;
  address?: string;
  postalCode?: string;
  remote?: boolean;
}

export interface JobOpeningRecord {
  id: string;
  companyId: string;
  title: string;
  description: string;
  requirements: string[];
  requiredSkills?: string[] | null;
  salary?: number | null;
  location?: JobOpeningLocation | null;
  status: string;
  workModel?: string | null;
  contractType?: string | null;
  degreeType?: string | null;
  minExperience?: number | null;
  maxExperience?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  requireCompleteGraduation?: boolean | null;
  availableForRelocation?: boolean | null;
  benefits?: string[] | null;
  otherBenefits?: string[] | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  expirationDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
  company?: JobOpeningCompany;
}

export interface FindManyJobOpeningsParams {
  companyId?: string;
  companyTradeName?: string;
  title?: string;
  description?: string;
  status?: string;
  workModel?: string;
  contractType?: string;
  degreeType?: string;
  location?: string;
  city?: string;
  state?: string;
  country?: string;
  salaryMin?: number;
  salaryMax?: number;
  minAge?: number;
  maxAge?: number;
  minExperience?: number;
  maxExperience?: number;
  requireCompleteGraduation?: boolean;
  availableForRelocation?: boolean;
  benefits?: string[];
  createdAfter?: string;
  createdBefore?: string;
  expirationAfter?: string;
  expirationBefore?: string;
  sortBy?: "createdAt" | "updatedAt" | "title" | "salary" | "expirationDate";
  sortOrder?: "ASC" | "DESC";
  limit?: number;
  offset?: number;
}

export interface FindManyJobOpeningsMeta {
  total: number;
  limit: number;
  offset: number;
  page: number;
  totalPages: number;
}

export interface FindManyJobOpeningsResponse {
  records: JobOpeningRecord[];
  meta: FindManyJobOpeningsMeta;
}

export const jobOpeningService = {
  findMany: async (
    params?: FindManyJobOpeningsParams
  ): Promise<FindManyJobOpeningsResponse> => {
    const response = await api.get<FindManyJobOpeningsResponse>(
      "/job-openings",
      { params }
    );
    return response.data;
  },

  findById: async (id: string): Promise<JobOpeningRecord> => {
    const response = await api.get<JobOpeningRecord>(`/job-openings/${id}`);
    return response.data;
  },
};
