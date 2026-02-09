import { api } from './api';

export const JOB_APPLICATION_STATUS = {
  APPLIED: 'applied',
  REVIEWING: 'reviewing',
  INTERVIEWING: 'interviewing',
  OFFER_SENT: 'offer_sent',
  HIRED: 'hired',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
  EXPIRED: 'expired',
} as const;

export type JobApplicationStatusValue =
  (typeof JOB_APPLICATION_STATUS)[keyof typeof JOB_APPLICATION_STATUS];

export interface JobApplicationCompany {
  id: string;
  tradeName?: string;
  corporateName?: string;
  logoUrl?: string | null;
  sector?: string;
  size?: string;
}

export interface JobOpeningRef {
  id: string;
  title: string;
  description?: string;
  requirements?: string[];
  workModel?: string | null;
  contractType?: string | null;
  salary?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  location?: { city?: string; state?: string; country?: string; remote?: boolean } | null;
  expirationDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
  company?: JobApplicationCompany;
}

export interface JobApplicationRecord {
  id: string;
  jobId: string;
  studentId: string;
  status: JobApplicationStatusValue;
  coverLetter: string | null;
  feedback: string | null;
  createdAt: string;
  updatedAt: string;
  jobOpening?: JobOpeningRef;
}

export interface FindManyJobApplicationsParams {
  jobId?: string;
  status?: JobApplicationStatusValue;
  limit?: number;
  offset?: number;
}

export interface FindManyJobApplicationsMeta {
  total: number;
  limit: number;
  offset: number;
  page: number;
  totalPages: number;
}

export interface FindManyJobApplicationsResponse {
  records: JobApplicationRecord[];
  meta: FindManyJobApplicationsMeta;
}

export const jobApplicationService = {
  findMany: async (
    params?: FindManyJobApplicationsParams
  ): Promise<FindManyJobApplicationsResponse> => {
    const response = await api.get<FindManyJobApplicationsResponse>(
      '/job-applications',
      { params }
    );
    return response.data;
  },

  findById: async (id: string): Promise<JobApplicationRecord> => {
    const response = await api.get<JobApplicationRecord>(
      `/job-applications/${id}`
    );
    return response.data;
  },

  create: async (params: {
    jobId: string;
    studentId: string;
    coverLetter?: string | null;
  }): Promise<JobApplicationRecord> => {
    const response = await api.post<JobApplicationRecord>('/job-applications', {
      jobId: params.jobId,
      studentId: params.studentId,
      coverLetter:
        params.coverLetter != null && params.coverLetter.trim().length > 0
          ? params.coverLetter.trim()
          : null,
    });
    return response.data;
  },

  /** PATCH /job-applications/:id/cover-letter — coverLetter obrigatório, 10–2000 caracteres */
  updateCoverLetter: async (
    id: string,
    payload: { coverLetter: string }
  ): Promise<JobApplicationRecord> => {
    const response = await api.patch<JobApplicationRecord>(
      `/job-applications/${id}/cover-letter`,
      payload
    );
    return response.data;
  },

  /** PATCH /job-applications/:id/status — status obrigatório, feedback opcional */
  updateStatus: async (
    id: string,
    payload: { status: JobApplicationStatusValue; feedback?: string | null }
  ): Promise<JobApplicationRecord> => {
    const response = await api.patch<JobApplicationRecord>(
      `/job-applications/${id}/status`,
      payload
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/job-applications/${id}`);
  },
};
