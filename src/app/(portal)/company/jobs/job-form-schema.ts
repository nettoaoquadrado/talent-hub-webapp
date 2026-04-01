import { z } from "zod";
import { parseZipcode } from "@/lib/viacep";
import type { JobOpeningRecord } from "@/services/job-opening-service";
import type { CreateJobOpeningPayload } from "@/services/job-opening-service";

const requirementItem = z.string().max(500, "Máx. 500 caracteres");

function isValidDateString(s: string): boolean {
  if (!s || s.length !== 10) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

const JOB_STATUS_VALUES = ["open", "draft", "closed", "on_hold"] as const;

export const createJobSchema = z
  .object({
    title: z.string().min(3, "Mínimo 3 caracteres").max(200, "Máximo 200 caracteres"),
    status: z.enum(JOB_STATUS_VALUES).optional(),
    description: z.string().min(10, "Mínimo 10 caracteres").max(5000, "Máximo 5000 caracteres"),
    requirements: z.array(requirementItem).max(20, "Máximo 20 requisitos"),
    acceptAutoApply: z.boolean().optional(),
    workModel: z.string().optional(),
    contractType: z.string().optional(),
    degreeType: z.string().optional(),
    seniority: z.string().optional(),
    salary: z.union([z.number(), z.nan(), z.string()]).optional(),
    salaryMin: z.union([z.number(), z.nan(), z.string()]).optional(),
    salaryMax: z.union([z.number(), z.nan(), z.string()]).optional(),
    addressStreet: z.string().optional(),
    addressNumber: z.string().optional(),
    addressComplement: z.string().optional(),
    addressNeighborhood: z.string().optional(),
    addressCity: z.string().optional(),
    addressState: z.string().optional(),
    addressCountry: z.string().optional(),
    addressZipCode: z.string().optional(),
    minExperience: z.union([z.number(), z.nan(), z.string()]).optional(),
    minAge: z.union([z.number().int().min(14).max(100), z.nan(), z.string()]).optional(),
    maxAge: z.union([z.number().int().min(14).max(100), z.nan(), z.string()]).optional(),
    requireCompleteGraduation: z.boolean().optional(),
    availableForRelocation: z.boolean().optional(),
    benefits: z.array(z.string()).optional(),
    otherBenefits: z.array(z.string().max(100)).optional(),
    startDate: z.string().min(1, "Data de início é obrigatória"),
    endDate: z.string().min(1, "Data de término é obrigatória"),
  })
  .refine(
    (data) => !data.startDate?.trim() || isValidDateString(data.startDate.trim()),
    { message: "Data de início inválida.", path: ["startDate"] }
  )
  .refine(
    (data) => !data.endDate?.trim() || isValidDateString(data.endDate.trim()),
    { message: "Data de término inválida.", path: ["endDate"] }
  )
  .refine(
    (data) => {
      if (!data.startDate?.trim() || !data.endDate?.trim()) return true;
      if (!isValidDateString(data.startDate.trim()) || !isValidDateString(data.endDate.trim())) return true;
      return new Date(data.startDate) <= new Date(data.endDate);
    },
    { message: "Data de início deve ser anterior à data de término.", path: ["endDate"] }
  )
  .refine(
    (data) => {
      const min = typeof data.salaryMin === "number" && !Number.isNaN(data.salaryMin) ? data.salaryMin : null;
      const max = typeof data.salaryMax === "number" && !Number.isNaN(data.salaryMax) ? data.salaryMax : null;
      if (min != null && max != null) return min <= max;
      return true;
    },
    { message: "Salário mínimo não pode ser maior que o máximo.", path: ["salaryMax"] }
  )
  .refine(
    (data) => {
      const min = typeof data.minAge === "number" && !Number.isNaN(data.minAge) ? data.minAge : null;
      const max = typeof data.maxAge === "number" && !Number.isNaN(data.maxAge) ? data.maxAge : null;
      if (min != null && max != null) return min <= max;
      return true;
    },
    { message: "Idade mínima não pode ser maior que a máxima.", path: ["maxAge"] }
  );

export type CreateJobFormValues = z.infer<typeof createJobSchema>;

export function toNum(v: unknown): number | null {
  if (v === "" || v === undefined || v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export const defaultFormValues: CreateJobFormValues = {
  title: "",
  status: undefined,
  description: "",
  requirements: [],
  acceptAutoApply: true,
  workModel: "",
  contractType: "",
  degreeType: "",
  seniority: "",
  salary: undefined,
  salaryMin: undefined,
  salaryMax: undefined,
  addressStreet: "",
  addressNumber: "",
  addressComplement: "",
  addressNeighborhood: "",
  addressCity: "",
  addressState: "",
  addressCountry: "Brasil",
  addressZipCode: "",
  minExperience: undefined,
  minAge: undefined,
  maxAge: undefined,
  requireCompleteGraduation: false,
  availableForRelocation: false,
  benefits: [],
  otherBenefits: [],
  startDate: "",
  endDate: "",
};

function toDateOnly(value: string | null | undefined): string {
  if (!value) return "";
  const d = value.slice(0, 10);
  return d.length === 10 ? d : "";
}

export function jobToFormValues(job: JobOpeningRecord): CreateJobFormValues {
  return {
    title: job.title ?? "",
    status: (job.status && JOB_STATUS_VALUES.includes(job.status as (typeof JOB_STATUS_VALUES)[number])) ? job.status as (typeof JOB_STATUS_VALUES)[number] : undefined,
    description: job.description ?? "",
    requirements: job.requirements?.length ? [...job.requirements] : [],
    acceptAutoApply: job.acceptAutoApply ?? true,
    workModel: job.workModel ?? "",
    contractType: job.contractType ?? "",
    degreeType: job.degreeType ?? "",
    seniority: job.seniority ?? "",
    salary: job.salary ?? undefined,
    salaryMin: job.salaryMin ?? undefined,
    salaryMax: job.salaryMax ?? undefined,
    addressStreet: job.addressStreet ?? "",
    addressNumber: job.addressNumber ?? "",
    addressComplement: job.addressComplement ?? "",
    addressNeighborhood: job.addressNeighborhood ?? "",
    addressCity: job.addressCity ?? "",
    addressState: (job.addressState ?? "").trim().toUpperCase(),
    addressCountry: job.addressCountry ?? "Brasil",
    addressZipCode: job.addressZipCode ?? "",
    minExperience: job.minExperience ?? undefined,
    minAge: job.minAge ?? undefined,
    maxAge: job.maxAge ?? undefined,
    requireCompleteGraduation: job.requireCompleteGraduation ?? false,
    availableForRelocation: job.availableForRelocation ?? false,
    benefits: job.benefits?.length ? [...job.benefits] : [],
    otherBenefits: job.otherBenefits?.length ? [...job.otherBenefits] : [],
    startDate: toDateOnly(job.startDate),
    endDate: toDateOnly(job.endDate),
  };
}

function buildPayloadFromValues(values: CreateJobFormValues): Omit<CreateJobOpeningPayload, "companyId"> {
  const requirements = (values.requirements ?? []).map((r) => r.trim()).filter((r) => r.length >= 3);
  const zipDigits = parseZipcode(values.addressZipCode ?? "");
  const addressNumber = values.addressNumber?.trim();
  const base: Omit<CreateJobOpeningPayload, "companyId"> = {
    title: values.title.trim(),
    description: values.description.trim(),
    requirements,
    acceptAutoApply: values.acceptAutoApply ?? true,
    workModel: values.workModel?.trim() || undefined,
    contractType: values.contractType?.trim() || undefined,
    degreeType: values.degreeType?.trim() || undefined,
    seniority: values.seniority?.trim() || undefined,
    salary: toNum(values.salary) ?? undefined,
    salaryMin: toNum(values.salaryMin) ?? undefined,
    salaryMax: toNum(values.salaryMax) ?? undefined,
    addressStreet: values.addressStreet?.trim() || undefined,
    addressNumber: addressNumber && /^\d+$/.test(addressNumber) ? addressNumber : undefined,
    addressComplement: values.addressComplement?.trim() || undefined,
    addressNeighborhood: values.addressNeighborhood?.trim() || undefined,
    addressCity: values.addressCity?.trim() || undefined,
    addressState: values.addressState?.trim().toUpperCase() || undefined,
    addressCountry: values.addressCountry?.trim() || undefined,
    addressZipCode: zipDigits.length === 8 ? zipDigits : undefined,
    minExperience: toNum(values.minExperience) ?? undefined,
    minAge: toNum(values.minAge) ?? undefined,
    maxAge: toNum(values.maxAge) ?? undefined,
    requireCompleteGraduation: values.requireCompleteGraduation ?? undefined,
    availableForRelocation: values.availableForRelocation ?? undefined,
    benefits: values.benefits?.length ? values.benefits : undefined,
    otherBenefits: (() => {
      const list = values.otherBenefits?.filter((b) => b.trim().length >= 3).map((b) => b.trim()) ?? [];
      return list.length > 0 ? list : undefined;
    })(),
    startDate: values.startDate?.trim() || undefined,
    endDate: values.endDate?.trim() || undefined,
  };
  return base;
}

export function buildCreatePayload(values: CreateJobFormValues, companyId: string): CreateJobOpeningPayload {
  return { ...buildPayloadFromValues(values), companyId };
}

export function buildUpdatePayload(values: CreateJobFormValues): Omit<CreateJobOpeningPayload, "companyId"> {
  return {
    ...buildPayloadFromValues(values),
    ...(values.status ? { status: values.status } : {}),
  };
}
