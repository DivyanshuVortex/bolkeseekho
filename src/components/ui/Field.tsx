"use client";
// components/ui/Field.tsx — outlined floating-label input with top-border label

import React, { useId } from "react";

export interface FieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  error?: string;
}

export function Field({
  label,
  error,
  className = "",
  ...rest
}: FieldProps) {
  const id = useId();

  return (
    <div className={`bks-field-wrap ${className}`.trim()}>
      <label htmlFor={id} className="bks-field-label">
        {label}
      </label>
      <input
        id={id}
        className={`bks-field-input ${error ? "bks-field-input--error" : ""}`.trim()}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error && (
        <p className="bks-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

