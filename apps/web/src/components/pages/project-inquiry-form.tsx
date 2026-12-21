"use client"

import { useRef, useState, type FormEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  EMPTY_VALUES,
  projectInquiryFormSchema,
  type ProjectInquiryFormInput,
  type ProjectInquiryFormOutput,
} from "@/components/pages/project-inquiry-form-schema"
import { ProjectTypeSelector } from "@/components/pages/project-inquiry-project-type-selector"
import { ProjectInquirySubmitFooter } from "@/components/pages/project-inquiry-submit-footer"

export function ProjectInquiryForm({
  idPrefix,
  onSubmit: submitInquiry,
}: {
  idPrefix: string
  onSubmit: (
    input: ProjectInquiryFormOutput & { idempotencyKey: string }
  ) => Promise<unknown>
}) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProjectInquiryFormInput, unknown, ProjectInquiryFormOutput>({
    resolver: zodResolver(projectInquiryFormSchema),
    defaultValues: EMPTY_VALUES,
  })
  const keyRef = useRef<{ fingerprint: string; key: string } | null>(null)
  const [state, setState] = useState<{
    kind: "idle" | "success" | "error"
    message: string
  }>({ kind: "idle", message: "" })

  const onSubmit = async (values: ProjectInquiryFormOutput) => {
    const fingerprint = JSON.stringify(values)
    const idempotencyKey =
      keyRef.current?.fingerprint === fingerprint
        ? keyRef.current.key
        : crypto.randomUUID()
    keyRef.current = { fingerprint, key: idempotencyKey }
    setState({ kind: "idle", message: "Submitting your inquiry…" })
    try {
      await submitInquiry({ ...values, idempotencyKey })
      setState({
        kind: "success",
        message:
          "Your inquiry has been received. We will follow up in a few days.",
      })
    } catch {
      setState({
        kind: "error",
        message:
          "We could not submit your inquiry. Check your connection and try again. Your details are still here.",
      })
    }
  }

  const onSubmitEvent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void handleSubmit(onSubmit)(event)
  }

  return (
    <form
      onSubmit={onSubmitEvent}
      noValidate
      className="flex flex-col gap-5"
      aria-label="Project inquiry"
    >
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-name`}>Full name</FieldLabel>
        <Input
          id={`${idPrefix}-name`}
          autoComplete="name"
          aria-invalid={!!errors.fullName}
          {...register("fullName")}
        />
        <FieldError errors={[errors.fullName]} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-email`}>Work email</FieldLabel>
        <Input
          id={`${idPrefix}-email`}
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.workEmail}
          {...register("workEmail")}
        />
        <FieldError errors={[errors.workEmail]} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-types-trigger`}>
          What are you building?
        </FieldLabel>
        <p className="text-copy-13 text-muted-foreground">
          Select every project type that applies.
        </p>
        <Controller
          control={control}
          name="projectTypes"
          render={({ field }) => {
            return (
              <ProjectTypeSelector
                idPrefix={idPrefix}
                value={field.value}
                invalid={!!errors.projectTypes}
                onChange={field.onChange}
              />
            )
          }}
        />
        <FieldError
          id={`${idPrefix}-types-error`}
          errors={[errors.projectTypes]}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-message`}>
          Project description
        </FieldLabel>
        <Textarea
          id={`${idPrefix}-message`}
          rows={5}
          aria-invalid={!!errors.message}
          {...register("message")}
        />
        <FieldDescription>
          Share the goal and the main challenge. 20 to 2,000 characters.
        </FieldDescription>
        <FieldError errors={[errors.message]} />
      </Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-company`}>
            Company name{" "}
            <span className="text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id={`${idPrefix}-company`}
            autoComplete="organization"
            {...register("companyName")}
          />
          <FieldError errors={[errors.companyName]} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-size`}>
            Company size{" "}
            <span className="text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input id={`${idPrefix}-size`} {...register("companySize")} />
          <FieldError errors={[errors.companySize]} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-website`}>
          Company website{" "}
          <span className="text-muted-foreground">(optional)</span>
        </FieldLabel>
        <Input
          id={`${idPrefix}-website`}
          type="url"
          autoComplete="url"
          placeholder="https://"
          {...register("companyWebsite")}
        />
        <FieldError errors={[errors.companyWebsite]} />
      </Field>
      <ProjectInquirySubmitFooter state={state} isSubmitting={isSubmitting} />
    </form>
  )
}
