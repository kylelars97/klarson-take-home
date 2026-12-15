import { type FormEvent, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreatePersonInput,
  PersonDto,
  Role,
  UpdatePersonInput,
} from "../../../models/people.ts";
import { ROLES } from "../../../models/people.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { invalidatePeopleData } from "../../libs/invalidate.ts";
import { roleLabels } from "../../libs/labels.ts";
import { Modal } from "../../components/ui/Modal.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Input, Select } from "../../components/ui/Form.tsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.tsx";

type PersonMutation =
  | { kind: "create"; input: CreatePersonInput }
  | { kind: "update"; input: UpdatePersonInput };

export function PersonFormDialog(
  { open, person, currentPersonId, onClose }: {
    open: boolean;
    person?: PersonDto | null | undefined;
    currentPersonId: string;
    onClose: () => void;
  },
) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("mechanic");
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<UpdatePersonInput | null>(null);

  useEffect(() => {
    if (!open) return;
    mutation.reset();
    setName(person?.name ?? "");
    setRole(person?.role ?? "mechanic");
    setActive(person?.active ?? true);
    setFormError(null);
    setPendingConfirm(null);
  }, [open, person]);

  const mutation = useMutation({
    mutationFn: (payload: PersonMutation) =>
      payload.kind === "create"
        ? api.createPerson(payload.input)
        : api.updatePerson(person?.id ?? "", payload.input),
    onSuccess: async () => {
      setPendingConfirm(null);
      await invalidatePeopleData(queryClient);
      onClose();
    },
  });

  const isSelf = person?.id === currentPersonId;
  const deactivating = Boolean(person?.active) && !active;
  const changesRoleAway = Boolean(person && person.role === "mechanic" && role !== "mechanic");
  const removesAssignments = Boolean(person?.role === "mechanic") &&
    (deactivating || changesRoleAway);
  const pendingRoleChange = Boolean(
    pendingConfirm?.role && pendingConfirm.role !== person?.role,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError("Name is required.");
      return;
    }
    if (person) {
      const input: UpdatePersonInput = { name: name.trim(), role, active };
      if (removesAssignments) {
        mutation.reset();
        setPendingConfirm(input);
        return;
      }
      mutation.mutate({ kind: "update", input });
      return;
    }
    mutation.mutate({ kind: "create", input: { name: name.trim(), role } });
  }

  return (
    <>
      <Modal
        open={open}
        title={person ? `Edit ${person.name}` : "Add person"}
        description={person
          ? "Update directory role, name, or activity. History is always preserved."
          : "Add a pilot, mechanic, or service manager to the directory."}
        onClose={onClose}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {mutation.isError && !pendingConfirm
            ? <Alert tone="error" title="Person not saved">{errorMessage(mutation.error)}</Alert>
            : null}
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <Field label="Name" htmlFor="person-name" required>
            <Input
              id="person-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={500}
              required
            />
          </Field>
          <Field label="Directory role" htmlFor="person-role" required>
            <Select
              id="person-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {ROLES.map((value) => <option key={value} value={value}>{roleLabels[value]}</option>)}
            </Select>
          </Field>
          {person
            ? (
              <label className="flex items-start gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(event) => setActive(event.target.checked)}
                  disabled={isSelf}
                  className="mt-0.5 size-4 rounded border-slate-300 text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                />
                <span>
                  Active
                  <span className="block text-xs text-slate-500">
                    {isSelf
                      ? "John Smith cannot be deactivated in the demo."
                      : "Inactive people cannot report, repair, or be assigned."}
                  </span>
                </span>
              </label>
            )
            : null}
          {person && person.role === "mechanic" && removesAssignments
            ? (
              <Alert tone="warning" title="Assignment impact">
                Saving this change removes the mechanic from every unresolved issue. Completed
                repair history is retained.
              </Alert>
            )
            : null}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              {person ? "Save person" : "Add person"}
            </Button>
          </div>
        </form>
      </Modal>

      {pendingConfirm !== null
        ? (
          <ConfirmDialog
            open
            title={pendingRoleChange ? "Change this mechanic's role?" : "Deactivate this mechanic?"}
            description={pendingRoleChange
              ? "Changing away from mechanic removes all unresolved issue assignments. History remains intact."
              : "Deactivating removes this mechanic from every unresolved issue. Finalized service records and history remain intact."}
            confirmLabel={pendingRoleChange ? "Change role" : "Deactivate mechanic"}
            tone="warning"
            pending={mutation.isPending}
            error={mutation.isError ? errorMessage(mutation.error) : null}
            onCancel={() => setPendingConfirm(null)}
            onConfirm={() => {
              if (pendingConfirm) mutation.mutate({ kind: "update", input: pendingConfirm });
            }}
          />
        )
        : null}
    </>
  );
}
