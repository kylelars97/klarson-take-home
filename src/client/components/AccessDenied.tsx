import { ShieldAlert } from "lucide-react";
import { EmptyState } from "./ui/States.tsx";
import { LinkButton } from "./ui/LinkButton.tsx";

export function AccessDenied() {
  return (
    <EmptyState
      icon={<ShieldAlert className="size-5 text-amber-600" aria-hidden="true" />}
      title="Service manager access required"
      description="Switch your acting role to service manager from the Profile screen to administer this area."
      action={<LinkButton to="/profile" variant="secondary" size="sm">Open profile</LinkButton>}
    />
  );
}
