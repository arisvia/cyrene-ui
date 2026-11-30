import { createContext, useContext, type Accessor } from 'solid-js'

export interface FormFieldContextValue {
  id: Accessor<string>
  describedBy: Accessor<string | undefined>
  invalid: Accessor<boolean>
}

export const FormFieldContext = createContext<FormFieldContextValue>()

export function useFormField(): FormFieldContextValue | undefined {
  return useContext(FormFieldContext)
}
