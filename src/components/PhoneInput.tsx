"use client";

import { Input } from "@/components/ui/input";

interface PhoneInputProps {
  id?: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  invalid?: boolean;
}

const COUNTRY_CODE = "+252";

export default function PhoneInput({
  id,
  name,
  value,
  onChange,
  required,
  invalid,
}: PhoneInputProps) {
  return (
    <>
      <input type="hidden" name={name} value={`${COUNTRY_CODE} ${value}`} />
      <Input
        id={id}
        lead={COUNTRY_CODE}
        placeholder="63 1234567"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        aria-invalid={invalid || undefined}
        pattern="\d{2} ?\d{7}"
        title="Nine digits, like 63 1234567"
      />
    </>
  );
}
