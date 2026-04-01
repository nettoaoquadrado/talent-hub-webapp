import { api } from "./api";

export interface SkillRecord {
  id: string;
  name: string;
  type?: string;
}

export interface FindManySkillsParams {
  name?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

export interface FindManySkillsResponse {
  records: SkillRecord[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
}

export const skillService = {
  findMany: async (
    params?: FindManySkillsParams
  ): Promise<FindManySkillsResponse> => {
    const safeParams = {
      ...params,
      limit: Math.min(params?.limit ?? 100, 100),
    };
    const response = await api.get<FindManySkillsResponse>("/skills", {
      params: safeParams,
    });
    return response.data;
  },
};
