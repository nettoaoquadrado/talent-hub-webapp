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
  acceptAutoApply?: boolean | null;
  salary?: number | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressNeighborhood?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  addressZipCode?: string | null;
  status: string;
  workModel?: string | null;
  contractType?: string | null;
  degreeType?: string | null;
  seniority?: string | null;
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
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
  company?: JobOpeningCompany;
  applicationCount?: string | number | null;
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
  seniority?: string;
  addressCity?: string;
  addressState?: string;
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
  sortBy?: "createdAt" | "updatedAt" | "title" | "salary";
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

export interface CreateJobOpeningPayload {
  companyId: string;
  title: string;
  description: string;
  requirements: string[];
  status?: string | null;
  acceptAutoApply?: boolean | null;
  workModel?: string | null;
  contractType?: string | null;
  degreeType?: string | null;
  seniority?: string | null;
  salary?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressNeighborhood?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  addressZipCode?: string | null;
  requiredSkills?: string[] | null;
  minExperience?: number | null;
  maxExperience?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  requireCompleteGraduation?: boolean | null;
  availableForRelocation?: boolean | null;
  benefits?: string[] | null;
  otherBenefits?: string[] | null;
  startDate?: string | null;
  endDate?: string | null;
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

  create: async (
    payload: CreateJobOpeningPayload
  ): Promise<JobOpeningRecord> => {
    const response = await api.post<JobOpeningRecord>("/job-openings", payload);
    return response.data;
  },

  update: async (
    id: string,
    payload: Omit<CreateJobOpeningPayload, "companyId">
  ): Promise<JobOpeningRecord> => {
    const response = await api.put<JobOpeningRecord>(
      `/job-openings/${id}`,
      payload
    );
    return response.data;
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/job-openings/${id}`);
  },
};
