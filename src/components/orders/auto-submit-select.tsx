"use client";

import { Select, type SelectProps } from "@/components/ui/field";

/** Select that submits its form on change (the form still works without JS via its button). */
export function AutoSubmitSelect(props: Omit<SelectProps, "onChange">) {
  return <Select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
