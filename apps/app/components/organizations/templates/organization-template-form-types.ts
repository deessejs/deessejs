import type {
  FormAsyncValidateOrFn,
  FormValidateOrFn,
  ReactFormExtendedApi,
} from "@tanstack/react-form"
import type { ReactNode } from "react"
import type { FormValues } from "@/components/organizations/templates/create-organization-template-form"

export type OrganizationTemplateFieldsComponent = <
  TOnMount extends FormValidateOrFn<FormValues> | undefined,
  TOnChange extends FormValidateOrFn<FormValues> | undefined,
  TOnChangeAsync extends FormAsyncValidateOrFn<FormValues> | undefined,
  TOnBlur extends FormValidateOrFn<FormValues> | undefined,
  TOnBlurAsync extends FormAsyncValidateOrFn<FormValues> | undefined,
  TOnSubmit extends FormValidateOrFn<FormValues> | undefined,
  TOnSubmitAsync extends FormAsyncValidateOrFn<FormValues> | undefined,
  TOnDynamic extends FormValidateOrFn<FormValues> | undefined,
  TOnDynamicAsync extends FormAsyncValidateOrFn<FormValues> | undefined,
  TOnServer extends FormAsyncValidateOrFn<FormValues> | undefined,
  TSubmitMeta,
>(props: {
  form: ReactFormExtendedApi<
    FormValues,
    TOnMount,
    TOnChange,
    TOnChangeAsync,
    TOnBlur,
    TOnBlurAsync,
    TOnSubmit,
    TOnSubmitAsync,
    TOnDynamic,
    TOnDynamicAsync,
    TOnServer,
    TSubmitMeta
  >
}) => ReactNode
