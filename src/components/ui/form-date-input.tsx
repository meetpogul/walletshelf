"use client";

import {
  useController,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { DateInput, type DateInputProps } from "./date-input";

// The date field for react-hook-form: the form holds YYYY-MM-DD.
export function FormDateInput<TValues extends FieldValues>({
  control,
  name,
  ...props
}: Omit<DateInputProps, "value" | "defaultValue" | "onChange" | "name"> & {
  control: Control<TValues>;
  name: Path<TValues>;
}) {
  const {
    field: { ref: inputRef, value, onChange, onBlur },
  } = useController({ control, name });

  return (
    <DateInput
      {...props}
      name={name}
      onBlur={(event) => {
        onBlur();
        props.onBlur?.(event);
      }}
      onChange={onChange}
      ref={inputRef}
      value={String(value ?? "")}
    />
  );
}
