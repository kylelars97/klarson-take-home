import { createContext, type ReactNode, useContext } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ProfileDto, Role } from "../../models/people.ts";
import { api } from "./api-client.ts";
import { queryKeys } from "./query-keys.ts";

interface ProfileContextValue {
  profile: ProfileDto;
  actingRole: Role;
  isServiceManager: boolean;
  canRepair: boolean;
  isSwitchingRole: boolean;
  setActingRole: (role: Role) => Promise<ProfileDto>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider(
  { profile, children }: { profile: ProfileDto; children: ReactNode },
) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (role: Role) => api.updateProfile({ actingRole: role }),
    onSuccess: async (next) => {
      queryClient.setQueryData(queryKeys.profile, next);
      await queryClient.invalidateQueries();
    },
  });

  const value: ProfileContextValue = {
    profile,
    actingRole: profile.actingRole,
    isServiceManager: profile.actingRole === "service_manager",
    canRepair: profile.actingRole === "mechanic" || profile.actingRole === "service_manager",
    isSwitchingRole: mutation.isPending,
    setActingRole: (role: Role) => mutation.mutateAsync(role),
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error("useProfile must be used within a ProfileProvider.");
  return value;
}
