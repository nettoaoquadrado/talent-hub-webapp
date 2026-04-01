import { api } from "./api";

export interface CompanyRecord {
  id: string;
  corporateName: string;
  tradeName: string;
  cnpj?: string;
  description?: string | null;
  sector?: string | null;
  size: string;
  foundedYear?: number | null;
  websiteUrl?: string | null;
  linkedinUrl?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  contactEmail: string;
  contactPhone?: string | null;
  locationCity: string;
  locationState: string;
  locationZipcode?: string | null;
  locationNumber?: string | null;
  locationNeighborhood?: string | null;
  locationComplement?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FindManyCompaniesParams {
  cnpj?: string;
  tradeName?: string;
  sector?: string;
  size?: string;
  locationCity?: string;
  locationState?: string;
  limit?: number;
  offset?: number;
}

export interface FindManyCompaniesMeta {
  total: number;
  limit: number;
  offset: number;
  page: number;
  totalPages: number;
}

export interface FindManyCompaniesResponse {
  records: CompanyRecord[];
  meta: FindManyCompaniesMeta;
}

export interface CreateCompanyPayload {
  user: {
    email: string;
    password: string;
  };
  corporateName: string;
  tradeName: string;
  cnpj: string;
  size: string;
  contactEmail: string;
  contactPhone?: string | null;
  locationAddress: string;
  locationCity: string;
  locationState: string;
  locationZipcode: string;
  locationNumber: number;
  locationNeighborhood: string;
  locationComplement?: string | null;
}

export interface UpdateCompanyPayload {
  corporateName?: string;
  tradeName?: string;
  cnpj?: string;
  description?: string | null;
  sector?: string | null;
  size?: string;
  foundedYear?: number | null;
  websiteUrl?: string | null;
  linkedinUrl?: string | null;
  logoUrl?: string | null;
  contactEmail?: string;
  contactPhone?: string | null;
  locationAddress?: string;
  locationCity?: string;
  locationState?: string;
  locationZipcode?: string;
  locationNumber?: string | number;
  locationNeighborhood?: string | null;
  locationComplement?: string | null;
}

export const companyService = {
  create: async (payload: CreateCompanyPayload): Promise<CompanyRecord> => {
    const response = await api.post<CompanyRecord>("/companies", payload);
    return response.data;
  },

  findMe: async (): Promise<CompanyRecord> => {
    const response = await api.get<CompanyRecord>("/companies/me");
    return response.data;
  },

  update: async (id: string, payload: UpdateCompanyPayload): Promise<CompanyRecord> => {
    const response = await api.put<CompanyRecord>(`/companies/${id}`, payload);
    return response.data;
  },

  findMany: async (
    params?: FindManyCompaniesParams
  ): Promise<FindManyCompaniesResponse> => {
    const response = await api.get<FindManyCompaniesResponse>("/companies", {
      params,
    });
    return response.data;
  },

  findById: async (id: string): Promise<CompanyRecord> => {
    const response = await api.get<CompanyRecord>(`/companies/${id}`);
    return response.data;
  },

  uploadLogo: async (id: string, file: File): Promise<CompanyRecord> => {
    const formData = new FormData();
    formData.append("logo", file);
    const response = await api.post<CompanyRecord>(`/companies/${id}/logo`, formData);
    return response.data;
  },

  uploadBanner: async (id: string, file: File): Promise<CompanyRecord> => {
    const formData = new FormData();
    formData.append("banner", file);
    const response = await api.post<CompanyRecord>(`/companies/${id}/banner`, formData);
    return response.data;
  },
};
