import { api } from './api';

export type UserRole = 'company' | 'student' | 'college'; 

export interface User {
  id: string
  email: string
  role: UserRole
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface FindManyUsersParams {
  role?: UserRole
  isActive?: boolean
  email?: string
  limit?: number
  offset?: number
}

export interface AuthPayload {
  email: string
  password: string
}

export interface AuthResponse {
  accessToken: string
  user: User
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

export interface CreateUserPayload {
  email: string
  password: string
  role?: UserRole 
}

export const userService = {
  auth: async (data: AuthPayload) => {
    const response = await api.post<AuthResponse>('/users/auth', data)
    return response.data
  },

  findById: async (id: string) => {
    const response = await api.get<User>(`/users/${id}`)
    return response.data
  },

  findMany: async (params?: FindManyUsersParams) => {
    const response = await api.get<User[]>('/users', {
      params, 
    })
    return response.data
  },

  changePassword: async (data: ChangePasswordPayload) => {
    await api.patch('/users/change-password', data)
  },

  create: async (data: CreateUserPayload) => {
    const response = await api.post<User>('/users', data)
    return response.data
  }
}