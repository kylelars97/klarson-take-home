export const ROLES = ["pilot", "mechanic", "service_manager"] as const;
export type Role = (typeof ROLES)[number];

export interface PersonDto {
  id: string;
  name: string;
  role: Role;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PersonReference {
  id: string;
  name: string;
}

export interface ProfileDto {
  person: PersonDto;
  actingRole: Role;
}

export interface PersonFilters {
  query?: string | undefined;
  role?: Role | undefined;
  active?: boolean | undefined;
}

export interface CreatePersonInput {
  name: string;
  role: Role;
}

export interface UpdatePersonInput {
  name?: string | undefined;
  role?: Role | undefined;
  active?: boolean | undefined;
}

export interface UpdateProfileInput {
  actingRole: Role;
}
