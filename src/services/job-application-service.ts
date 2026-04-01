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

/** Transições permitidas pelo backend (job-application-business.js) */
const ALLOWED_TRANSITIONS: Record<JobApplicationStatusValue, JobApplicationStatusValue[]> = {
  [JOB_APPLICATION_STATUS.APPLIED]: [
    JOB_APPLICATION_STATUS.REVIEWING,
    JOB_APPLICATION_STATUS.REJECTED,
    JOB_APPLICATION_STATUS.WITHDRAWN,
  ],
  [JOB_APPLICATION_STATUS.REVIEWING]: [
    JOB_APPLICATION_STATUS.INTERVIEWING,
    JOB_APPLICATION_STATUS.REJECTED,
  ],
  [JOB_APPLICATION_STATUS.INTERVIEWING]: [
    JOB_APPLICATION_STATUS.OFFER_SENT,
    JOB_APPLICATION_STATUS.REJECTED,
  ],
  [JOB_APPLICATION_STATUS.OFFER_SENT]: [
    JOB_APPLICATION_STATUS.HIRED,
    JOB_APPLICATION_STATUS.REJECTED,
    JOB_APPLICATION_STATUS.WITHDRAWN,
  ],
  [JOB_APPLICATION_STATUS.HIRED]: [],
  [JOB_APPLICATION_STATUS.REJECTED]: [],
  [JOB_APPLICATION_STATUS.WITHDRAWN]: [],
  [JOB_APPLICATION_STATUS.EXPIRED]: [],
};

/** Status que encerram o processo (não permitem nova transição) */
export const FINAL_STATUSES: JobApplicationStatusValue[] = [
  JOB_APPLICATION_STATUS.HIRED,
  JOB_APPLICATION_STATUS.REJECTED,
  JOB_APPLICATION_STATUS.WITHDRAWN,
  JOB_APPLICATION_STATUS.EXPIRED,
];

/** Próximos status permitidos para a empresa (sem WITHDRAWN — só estudante pode desistir) */
export function getAllowedNextStatusForCompany(
  currentStatus: JobApplicationStatusValue
): JobApplicationStatusValue[] {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? [];
  return allowed.filter((s) => s !== JOB_APPLICATION_STATUS.WITHDRAWN);
}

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
  createdAt?: string;
  updatedAt?: string;
  company?: JobApplicationCompany;
}

/** Estudante retornado junto da candidatura (ex.: listagem/detalhe para empresa) */
export interface JobApplicationStudent {
  id: string;
  fullName?: string;
  academicEmail?: string;
  phoneNumber?: string | null;
  birthDate?: string | null;
}

export interface JobApplicationFeedbackRecord {
  id: string;
  status: JobApplicationStatusValue;
  feedback: string;
  createdAt: string;
}

/** Breakdown do score (0–100) por critério */
export interface ScoreBreakdown {
  skillsMatch?: number;
  educationMatch?: number;
  experienceMatch?: number;
  locationMatch?: number;
  salaryMatch?: number;
}

export interface JobApplicationRecord {
  id: string;
  jobId: string;
  studentId: string;
  status: JobApplicationStatusValue;
  coverLetter: string | null;
  feedback: string | null;
  /** Indica se a candidatura foi criada automaticamente pelo worker de auto-aplicação */
  isAutoApply?: boolean;
  createdAt: string;
  updatedAt: string;
  /** Score 0–100 (fit candidato × vaga). Null se ainda não calculado. */
  finalScore?: number | null;
  /** Detalhamento por critério (skills, educação, experiência, local, salário) */
  scoreBreakdown?: ScoreBreakdown | null;
  /** Resumo em texto gerado por IA para o recrutador */
  aiInsights?: string | null;
  jobOpening?: JobOpeningRef;
  student?: JobApplicationStudent;
  feedbacks?: JobApplicationFeedbackRecord[];
}

export interface FindManyJobApplicationsParams {
  jobId?: string;
  status?: JobApplicationStatusValue;
  companyId?: string;
  companyTradeName?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'finalScore';
  sortOrder?: 'ASC' | 'DESC';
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

  /** POST /job-applications/:id/score — calcula e persiste score (breakdown + aiInsights). Apenas empresa. */
  computeScore: async (id: string): Promise<JobApplicationRecord> => {
    const response = await api.post<JobApplicationRecord>(
      `/job-applications/${id}/score`
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/job-applications/${id}`);
  },
};
