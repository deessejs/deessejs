"use client"

import { useRef, useState, type FormEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  PROJECT_INQUIRY_PROJECT_TYPES,
  ProjectInquirySubmissionV1,
} from "@workspace/contracts/v1"

import { orpc } from "@/lib/orpc"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

const PROJECT_TYPE_LABELS: Record<
  (typeof PROJECT_INQUIRY_PROJECT_TYPES)[number],
  string
> = {
  mobile_app: "Mobile application",
  saas: "SaaS product",
  api: "API or backend",
  package_sdk: "Package or SDK",
  mcp_integration: "MCP integration",
  other: "Other or not sure yet",
}

const projectInquiryFormSchema = ProjectInquirySubmissionV1.omit({
  idempotencyKey: true,
})
type ProjectInquiryFormInput = z.input<typeof projectInquiryFormSchema>
type ProjectInquiryFormOutput = z.output<typeof projectInquiryFormSchema>

const EMPTY_VALUES: ProjectInquiryFormInput = {
  fullName: "",
  workEmail: "",
  projectTypes: [],
  message: "",
  companyName: "",
  companySize: "",
  companyWebsite: "",
}

function toggleProjectType(
  selectedTypes: ProjectInquiryFormOutput["projectTypes"],
  type: ProjectInquiryFormOutput["projectTypes"][number],
  checked: boolean | "indeterminate"
) {
  return checked
    ? [...selectedTypes, type]
    : selectedTypes.filter((selected) => selected !== type)
}

export function ProjectInquiryForm({ idPrefix }: { idPrefix: string }) {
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
      await orpc.projectInquiries.submit({ ...values, idempotencyKey })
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
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={`${idPrefix}-types-error`}
      >
        <legend className="text-label-13 font-medium">
          What are you building?
        </legend>
        <p className="text-copy-13 text-muted-foreground">
          Select every project type that applies.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PROJECT_INQUIRY_PROJECT_TYPES.map((type) => (
            <Controller
              key={type}
              control={control}
              name="projectTypes"
              render={({ field }) => {
                const checkboxId = `${idPrefix}-type-${type}`
                return (
                  <div className="flex items-center gap-2 text-copy-14">
                    <Checkbox
                      id={checkboxId}
                      checked={field.value.includes(type)}
                      onCheckedChange={(checked) =>
                        field.onChange(
                          toggleProjectType(field.value, type, checked)
                        )
                      }
                      aria-invalid={!!errors.projectTypes}
                    />
                    <label htmlFor={checkboxId}>
                      {PROJECT_TYPE_LABELS[type]}
                    </label>
                  </div>
                )
              }}
            />
          ))}
        </div>
        <FieldError
          id={`${idPrefix}-types-error`}
          errors={[errors.projectTypes]}
        />
      </fieldset>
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
      <div className="flex flex-col items-start gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          className={
            state.kind === "error"
              ? "text-copy-13 text-destructive"
              : "text-copy-13 text-muted-foreground"
          }
        >
          {state.message || "We will follow up in a few days."}
        </p>
        <Button
          type="submit"
          disabled={isSubmitting || state.kind === "success"}
        >
          {isSubmitting
            ? "Submitting…"
            : state.kind === "success"
              ? "Inquiry sent"
              : "Send inquiry"}
        </Button>
      </div>
    </form>
  )
}
