import { type FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { CreatePartInput, ReplacedPartDto } from "../../../../models/service-records.ts";
import { api, errorMessage } from "../../../libs/api-client.ts";
import { invalidateIssueData } from "../../../libs/invalidate.ts";
import { Alert } from "../../../components/ui/States.tsx";
import { Button } from "../../../components/ui/Button.tsx";
import { Field, Input } from "../../../components/ui/Form.tsx";
import { Modal } from "../../../components/ui/Modal.tsx";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.tsx";

interface ReplacedPartsEditorProps {
  issueId: string;
  parts: ReplacedPartDto[];
}

export function ReplacedPartsEditor({ issueId, parts }: ReplacedPartsEditorProps) {
  const queryClient = useQueryClient();
  const [partModal, setPartModal] = useState<"add" | ReplacedPartDto | null>(null);
  const [deleting, setDeleting] = useState<ReplacedPartDto | null>(null);

  const refresh = () => invalidateIssueData(queryClient, issueId);

  const addMutation = useMutation({
    mutationFn: (input: CreatePartInput) => api.addPart(issueId, input),
    onSuccess: async () => {
      setPartModal(null);
      await refresh();
    },
  });
  const editMutation = useMutation({
    mutationFn: ({ partId, input }: { partId: string; input: CreatePartInput }) =>
      api.updatePart(issueId, partId, input),
    onSuccess: async () => {
      setPartModal(null);
      await refresh();
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (partId: string) => api.deletePart(issueId, partId),
    onSuccess: async () => {
      setDeleting(null);
      await refresh();
    },
  });

  const editingPart = partModal && partModal !== "add" ? partModal : null;
  const partError = addMutation.isError
    ? errorMessage(addMutation.error)
    : editMutation.isError
    ? errorMessage(editMutation.error)
    : null;

  return (
    <div className="border-t border-slate-200 pt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Replaced parts
        </h3>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            addMutation.reset();
            editMutation.reset();
            setPartModal("add");
          }}
          icon={<Plus className="size-4" aria-hidden="true" />}
        >
          Add part
        </Button>
      </div>
      {parts.length === 0
        ? (
          <p className="text-sm text-slate-500">
            No replaced parts recorded yet. Parts are optional.
          </p>
        )
        : (
          <ul className="space-y-2">
            {parts.map((part) => (
              <li key={part.id} className="rounded-md border border-slate-200 px-3 py-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="text-sm">
                    <p className="font-medium text-slate-800">{part.partName}</p>
                    <p className="text-xs text-slate-500">P/N {part.partNumber}</p>
                    <p className="text-xs text-slate-500">
                      Serial {part.oldSerialNumber} → {part.newSerialNumber}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Edit ${part.partName}`}
                      onClick={() => {
                        editMutation.reset();
                        setPartModal(part);
                      }}
                      icon={<Pencil className="size-3.5" aria-hidden="true" />}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${part.partName}`}
                      onClick={() =>
                        setDeleting(part)}
                      icon={<Trash2 className="size-3.5 text-red-600" aria-hidden="true" />}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

      {partModal !== null
        ? (
          <Modal
            open
            title={editingPart ? "Edit replaced part" : "Add replaced part"}
            description="All four part fields are required."
            onClose={() => setPartModal(null)}
            size="md"
          >
            <PartForm
              initial={editingPart
                ? {
                  partName: editingPart.partName,
                  partNumber: editingPart.partNumber,
                  oldSerialNumber: editingPart.oldSerialNumber,
                  newSerialNumber: editingPart.newSerialNumber,
                }
                : { partName: "", partNumber: "", oldSerialNumber: "", newSerialNumber: "" }}
              submitLabel={editingPart ? "Save part" : "Add part"}
              pending={addMutation.isPending || editMutation.isPending}
              error={partError}
              onCancel={() => setPartModal(null)}
              onSubmit={(input) => {
                if (editingPart) {
                  editMutation.mutate({ partId: editingPart.id, input });
                } else {
                  addMutation.mutate(input);
                }
              }}
            />
          </Modal>
        )
        : null}

      {deleting !== null
        ? (
          <ConfirmDialog
            open
            title="Remove this replaced part?"
            description={deleting ? `${deleting.partName} · P/N ${deleting.partNumber}` : undefined}
            confirmLabel="Remove part"
            tone="danger"
            pending={deleteMutation.isPending}
            error={deleteMutation.isError ? errorMessage(deleteMutation.error) : null}
            onCancel={() => setDeleting(null)}
            onConfirm={() => {
              if (deleting) deleteMutation.mutate(deleting.id);
            }}
          />
        )
        : null}
    </div>
  );
}

interface PartFormProps {
  initial: CreatePartInput;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (input: CreatePartInput) => void;
}

function PartForm({ initial, submitLabel, pending, error, onCancel, onSubmit }: PartFormProps) {
  const [partName, setPartName] = useState(initial.partName);
  const [partNumber, setPartNumber] = useState(initial.partNumber);
  const [oldSerialNumber, setOldSerialNumber] = useState(initial.oldSerialNumber);
  const [newSerialNumber, setNewSerialNumber] = useState(initial.newSerialNumber);
  const [formError, setFormError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (
      !partName.trim() || !partNumber.trim() || !oldSerialNumber.trim() || !newSerialNumber.trim()
    ) {
      setFormError("Part name, part number, and both serial numbers are required.");
      return;
    }
    onSubmit({
      partName: partName.trim(),
      partNumber: partNumber.trim(),
      oldSerialNumber: oldSerialNumber.trim(),
      newSerialNumber: newSerialNumber.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {formError ? <Alert tone="error">{formError}</Alert> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Part name" htmlFor="part-name" required>
          <Input
            id="part-name"
            value={partName}
            onChange={(event) => setPartName(event.target.value)}
            maxLength={500}
          />
        </Field>
        <Field label="Part number" htmlFor="part-number" required>
          <Input
            id="part-number"
            value={partNumber}
            onChange={(event) => setPartNumber(event.target.value)}
            maxLength={500}
          />
        </Field>
        <Field label="Old serial number" htmlFor="part-old-serial" required>
          <Input
            id="part-old-serial"
            value={oldSerialNumber}
            onChange={(event) => setOldSerialNumber(event.target.value)}
            maxLength={500}
          />
        </Field>
        <Field label="New serial number" htmlFor="part-new-serial" required>
          <Input
            id="part-new-serial"
            value={newSerialNumber}
            onChange={(event) => setNewSerialNumber(event.target.value)}
            maxLength={500}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button type="submit" loading={pending}>{submitLabel}</Button>
      </div>
    </form>
  );
}
