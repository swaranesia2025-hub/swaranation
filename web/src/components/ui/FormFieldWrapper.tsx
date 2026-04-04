'use client';

import * as React from 'react';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';

type FormFieldWrapperProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> = {
  control: Control<TFieldValues>;
  name: TName;
  label?: string;
  description?: string;
  /** If true, only render the raw field without the FormItem/Label wrapping */
  bare?: boolean;
  children: (field: {
    value: TFieldValues[TName];
    onChange: (...event: unknown[]) => void;
    onBlur: () => void;
    disabled?: boolean;
    name: TName;
    ref: React.Ref<unknown>;
  }) => React.ReactNode;
};

/**
 * FormFieldWrapper — reusable typed wrapper around shadcn Form + FormField.
 * Combines FormField + FormItem + FormLabel + FormControl + FormMessage in one component.
 *
 * Usage:
 *   <FormFieldWrapper control={form.control} name="email" label="Email">
 *     {(field) => <Input {...field} />}
 *   </FormFieldWrapper>
 */
export function FormFieldWrapper<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  bare = false,
  children,
}: FormFieldWrapperProps<TFieldValues, TName>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        bare ? (
          <FormControl>{children(field as Parameters<typeof children>[0])}</FormControl>
        ) : (
          <FormItem>
            {label ? <FormLabel>{label}</FormLabel> : null}
            <FormControl>
              {children(field as Parameters<typeof children>[0])}
            </FormControl>
            {description ? <FormDescription>{description}</FormDescription> : null}
            <FormMessage />
          </FormItem>
        )
      )}
    />
  );
}
