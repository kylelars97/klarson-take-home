import { type FormEvent, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  AircraftDto,
  AircraftLifecycle,
  AircraftType,
  CreateAircraftInput,
  UpdateAircraftInput,
} from "../../../models/aircraft.ts";
import { AIRCRAFT_LIFECYCLES, AIRCRAFT_TYPES } from "../../../models/aircraft.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { invalidateAircraftData } from "../../libs/invalidate.ts";
import { aircraftTypeLabels, lifecycleLabels } from "../../libs/labels.ts";
import { Modal } from "../../components/ui/Modal.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Input, Select } from "../../components/ui/Form.tsx";

export interface AircraftFormDialogProps {
  open: boolean;
  aircraft?: AircraftDto | null | undefined;
  onClose: () => void;
}

export function AircraftFormDialog({ open, aircraft, onClose }: AircraftFormDialogProps) {
  const queryClient = useQueryClient();
  const [tailNumber, setTailNumber] = useState("");
  const [type, setType] = useState<AircraftType>("jet");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [lifecycle, setLifecycle] = useState<AircraftLifecycle>("active");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    mutation.reset();
    setTailNumber(aircraft?.tailNumber ?? "");
    setType(aircraft?.type ?? "jet");
    setMake(aircraft?.make ?? "");
    setModel(aircraft?.model ?? "");
    setYear(aircraft ? String(aircraft.year) : "");
    setLifecycle(aircraft?.lifecycle ?? "active");
    setFormError(null);
  }, [open, aircraft]);

  const mutation = useMutation({
    mutationFn: (input: CreateAircraftInput | UpdateAircraftInput) =>
      aircraft
        ? api.updateAircraft(aircraft.id, input)
        : api.createAircraft(input as CreateAircraftInput),
    onSuccess: async () => {
      await invalidateAircraftData(queryClient);
      onClose();
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsedYear = Number.parseInt(year, 10);
    if (!tailNumber.trim() || !make.trim() || !model.trim()) {
      setFormError("Tail number, make, and model are required.");
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear <= 0 || parsedYear > new Date().getFullYear()) {
      setFormError("Year must be a positive whole number no later than the current year.");
      return;
    }
    const input = {
      tailNumber: tailNumber.trim().toUpperCase(),
      type,
      make: make.trim(),
      model: model.trim(),
      year: parsedYear,
      lifecycle,
    };
    mutation.mutate(
      aircraft ? input : {
        tailNumber: input.tailNumber,
        type: input.type,
        make: input.make,
        model: input.model,
        year: input.year,
      },
    );
  }

  return (
    <Modal
      open={open}
      title={aircraft ? `Edit ${aircraft.tailNumber}` : "Add aircraft"}
      description={aircraft
        ? "Update fleet details. Open issues remain on the aircraft if it is retired."
        : "Register an aircraft in the operating fleet."}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {mutation.isError
          ? <Alert tone="error" title="Aircraft not saved">{errorMessage(mutation.error)}</Alert>
          : null}
        {formError ? <Alert tone="error">{formError}</Alert> : null}
        <Field
          label="Tail number"
          htmlFor="aircraft-tail"
          required
          hint="Stored uppercase; must be unique."
        >
          <Input
            id="aircraft-tail"
            value={tailNumber}
            onChange={(event) => setTailNumber(event.target.value)}
            maxLength={500}
            placeholder="N512SK"
            required
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type" htmlFor="aircraft-type" required>
            <Select
              id="aircraft-type"
              value={type}
              onChange={(event) => setType(event.target.value as AircraftType)}
            >
              {AIRCRAFT_TYPES.map((value) => (
                <option key={value} value={value}>{aircraftTypeLabels[value]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Year" htmlFor="aircraft-year" required>
            <Input
              id="aircraft-year"
              type="number"
              min={1}
              max={new Date().getFullYear()}
              value={year}
              onChange={(event) => setYear(event.target.value)}
              required
            />
          </Field>
          <Field label="Make" htmlFor="aircraft-make" required>
            <Input
              id="aircraft-make"
              value={make}
              onChange={(event) => setMake(event.target.value)}
              maxLength={500}
              required
            />
          </Field>
          <Field label="Model" htmlFor="aircraft-model" required>
            <Input
              id="aircraft-model"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              maxLength={500}
              required
            />
          </Field>
        </div>
        {aircraft
          ? (
            <Field
              label="Lifecycle"
              htmlFor="aircraft-lifecycle"
              hint="Retiring preserves open issues for review if the aircraft is reactivated."
            >
              <Select
                id="aircraft-lifecycle"
                value={lifecycle}
                onChange={(event) => setLifecycle(event.target.value as AircraftLifecycle)}
              >
                {AIRCRAFT_LIFECYCLES.map((value) => (
                  <option key={value} value={value}>{lifecycleLabels[value]}</option>
                ))}
              </Select>
            </Field>
          )
          : null}
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            {aircraft ? "Save aircraft" : "Add aircraft"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
