import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { cn } from "../libs/cn.ts";
import { Button } from "./ui/Button.tsx";
import { Field, Input } from "./ui/Form.tsx";

interface SearchFormProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  className?: string;
}

export function SearchForm({
  id,
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  className,
}: SearchFormProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      onSubmit={submit}
      className={cn("flex flex-col gap-2 sm:flex-row sm:items-end", className)}
    >
      <Field label={label} htmlFor={id} className="min-w-0 flex-1">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id={id}
            className="pl-8"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
          />
        </div>
      </Field>
      <Button type="submit" variant="secondary">Search</Button>
    </form>
  );
}
