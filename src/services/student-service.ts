import { api } from './api';

export interface StudentEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string | null;
  expectedGraduationDate: string | null;
  currentSemester: number | null;
  status: string;
}

export interface StudentExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
  isCurrentlyWorking: boolean;
}

export interface SkillRef {
  id: string;
  name: string;
  type?: string;
}

export interface StudentSkill {
  skillId: string;
  level: string;
  skill?: SkillRef;
}

export interface StudentCertification {
  name: string;
  issuingOrganization: string;
  issueDate: string;
  hasExpiration: boolean;
  expirationDate: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
}

export interface StudentLanguage {
  language: string;
  proficiency: string;
}

export interface CompanyViewRef {
  id: string;
  trade_name?: string;
  logo_url?: string;
}

export interface StudentView {
  viewedAt: string;
  company?: CompanyViewRef;
}

export interface Student {
  id: string;
  userId?: string;
  fullName: string;
  enrollmentNumber: string;
  progressPercentage?: number;
  performancePercentage?: number;
  isAutoApplyEnabled?: boolean | null;
  headline: string | null;
  bio: string | null;
  birthDate: string | null;
  academicEmail?: string | null;
  phoneNumber: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  resumeUrl: string | null;
  profilePictureUrl: string | null;
  targetRoles: string[] | null;
  salaryExpectationMin: number | string | null;
  workModels: string[] | null;
  contractTypes: string[] | null;
  availableForRelocation: boolean | null;
  availabilityToStart: boolean | null;
  gender: string | null;
  race: string | null;
  genderExpression: string | null;
  mainEducationLevel: string | null;
  isCurrentlyWorking: boolean | null;
  about: string | null;
  addressZipCode: string | null;
  addressStreet: string | null;
  addressNeighborhood: string | null;
  addressNumber: string | null;
  addressComplement: string | null;
  addressState: string | null;
  addressCity: string | null;
  addressCountry: string | null;
  createdAt: string;
  updatedAt: string;
  educations?: StudentEducation[];
  experiences?: StudentExperience[];
  skills?: StudentSkill[];
  certifications?: StudentCertification[];
  languages?: StudentLanguage[];
  views?: StudentView[];
}

export interface CreateStudentUser {
  email: string;
  password: string;
}

export interface CreateStudentEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate?: string | null;
  expectedGraduationDate?: string | null;
  currentSemester?: number | null;
  status: string;
}

export interface CreateStudentExperience {
  company: string;
  position: string;
  startDate: string;
  endDate?: string | null;
  description?: string | null;
  isCurrentlyWorking: boolean;
}

export interface CreateStudentSkill {
  skillId: string;
  level: string;
}

export interface CreateStudentCertification {
  name: string;
  issuingOrganization: string;
  issueDate: string;
  hasExpiration: boolean;
  expirationDate?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
}

export interface CreateStudentLanguage {
  language: string;
  proficiency: string;
}

export interface CreateStudentPayload {
  user: CreateStudentUser;
  fullName: string;
  enrollmentNumber: string;
  headline?: string | null;
  bio?: string | null;
  birthDate: string;
  phoneNumber?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  targetRoles?: string[];
  salaryExpectationMin?: number | null;
  workModels?: string[];
  contractTypes?: string[];
  availableForRelocation?: boolean | null;
  availabilityToStart?: boolean | null;
  gender?: string | null;
  race?: string | null;
  genderExpression?: string | null;
  mainEducationLevel?: string | null;
  isAutoApplyEnabled?: boolean | null;
  isCurrentlyWorking?: boolean | null;
  about?: string | null;
  addressZipCode?: string | null;
  addressStreet?: string | null;
  addressNeighborhood?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressState?: string | null;
  addressCity?: string | null;
  addressCountry?: string | null;
  educations?: CreateStudentEducation[];
  experiences?: CreateStudentExperience[];
  skills?: CreateStudentSkill[];
  certifications?: CreateStudentCertification[];
  languages?: CreateStudentLanguage[];
}

export type UpdateStudentPayload = Omit<CreateStudentPayload, 'user'>;

export interface FindManyStudentsParams {
  fullName?: string;
  addressCity?: string;
  addressState?: string;
  maxSalaryBudget?: number;
  workModels?: string[];
  contractTypes?: string[];
  availableForRelocation?: boolean;
  availabilityToStart?: boolean;
  skillIds?: string[];
  limit?: number;
  offset?: number;
}

export interface FindManyStudentsMeta {
  total: number;
  limit: number;
  offset: number;
  page: number;
  totalPages: number;
}

export interface FindManyStudentsResponse {
  records: Student[];
  meta: FindManyStudentsMeta;
}

export interface AddResumeResponse {
  resumeUrl: string;
}

export interface AddProfilePictureResponse {
  profilePictureUrl: string;
}

export const studentService = {
  findMe: async (): Promise<Student> => {
    const response = await api.get<Student>(`/students/me`);
    return response.data;
  },

  getProfileCompletationPercentage: async (): Promise<number> => {
    const response = await api.get<{ percentage: number }>(
      "/students/me/profile-completation-percentage"
    );
    return response.data.percentage;
  },

  findById: async (id: string): Promise<Student> => {
    const response = await api.get<Student>(`/students/${id}`);
    return response.data;
  },

  findMany: async (
    params?: FindManyStudentsParams
  ): Promise<FindManyStudentsResponse> => {
    const response = await api.get<FindManyStudentsResponse>('/students', {
      params,
    });
    return response.data;
  },

  create: async (payload: CreateStudentPayload): Promise<Student> => {
    const response = await api.post<Student>('/students', payload);
    return response.data;
  },

  update: async (
    id: string,
    payload: UpdateStudentPayload
  ): Promise<Student> => {
    const response = await api.put<Student>(`/students/${id}`, payload);
    return response.data;
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/students/${id}`);
  },

  addView: async (
    studentId: string,
    companyId: string
  ): Promise<void> => {
    await api.post(
      `/students/${studentId}/views/${companyId}`
    );
  },

  addResume: async (
    id: string,
    file: File
  ): Promise<AddResumeResponse> => {
    const formData = new FormData();
    formData.append('resume', file);
    const response = await api.post<AddResumeResponse>(
      `/students/${id}/resume`,
      formData
    );
    return response.data;
  },

  addProfilePicture: async (
    id: string,
    file: File
  ): Promise<AddProfilePictureResponse> => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    const response = await api.post<AddProfilePictureResponse>(
      `/students/${id}/profile-picture`,
      formData
    );
    return response.data;
  },
};
