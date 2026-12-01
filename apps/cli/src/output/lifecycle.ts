import type { OutputFormat } from "./selection.js"
import { CliError, internal } from "../errors/index.js"
import { formatError } from "./index.js"

export const success = <const T>(result: T) =>
  ({ status: "success", result, exitCode: 0 }) as const
export const failure = <const T>(result: T, exitCode = 1) =>
  ({ status: "failure", result, exitCode }) as const
export const cancelled = <const T>(result: T) =>
  ({ status: "cancelled", result, exitCode: 0 }) as const
export type Outcome<S, F = never, C = never> =
  | ReturnType<typeof success<S>>
  | ReturnType<typeof failure<F>>
  | ReturnType<typeof cancelled<C>>
type AnyOutcome = Outcome<unknown, unknown, unknown>
export type OutcomeOf<
  F extends (...args: never[]) => AnyOutcome | Promise<AnyOutcome>,
> = Awaited<ReturnType<F>>
export type Payload<
  O extends AnyOutcome,
  K extends AnyOutcome["status"],
> = Extract<O, { status: K }>["result"]

export type State = "idle" | "running" | AnyOutcome["status"]
export type RunningEvent = "progress" | AnyOutcome["status"]
export function transition(state: "idle", event: "start"): "running"
export function transition(
  state: "running",
  event: RunningEvent
): Exclude<State, "idle">
export function transition(state: State, event: "start" | RunningEvent): State {
  if (state === "idle" && event === "start") return "running"
  if (state === "running" && event !== "start")
    return event === "progress" ? "running" : event
  throw new Error(`Invalid command transition: ${state} -> ${event}`)
}

export type Presentation =
  | { kind: "none" }
  | { kind: "json"; value: unknown }
  | { kind: "stdout" | "stderr" | "spinner"; message: string }
export const none = (): Presentation => ({ kind: "none" })
export const json = (value: unknown): Presentation => ({ kind: "json", value })
export const text = (message: string): Presentation => ({
  kind: "stdout",
  message,
})
export const diagnostic = (message: string): Presentation => ({
  kind: "stderr",
  message,
})
export const spinner = (message: string): Presentation => ({
  kind: "spinner",
  message,
})
export type Phase = { message: string; detail?: boolean }
export type Invocation<P = Phase> = {
  progress: (event: P) => void
  verbose: boolean
}

type Render<T> = (payload: T, verbose: boolean) => Presentation
type Row<T> = Record<OutputFormat, Render<T>>
type Cause<T> =
  | { kind: "result"; result: T }
  | { kind: "rejection"; error: unknown }
export type Matrix<S, F, C, P> = {
  start: Row<void>
  progress: Row<P>
  success: Row<S>
  failure: Row<Cause<F>>
  cancelled: Row<C>
}
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)
export const cliError = (error: unknown) =>
  error instanceof CliError ? error : internal(messageOf(error))
export const errorFields = (error: CliError) => ({
  ok: false,
  code: error.code,
  message: error.message,
  hint: error.hint,
})
const rejected: Row<unknown> = {
  json: (error) => json(errorFields(cliError(error))),
  text: (error) => diagnostic(formatError(cliError(error))),
}
export const phaseOutput: Row<Phase> = {
  json: (p, verbose) =>
    p.detail && verbose ? diagnostic(`[verbose] ${p.message}`) : none(),
  text: (p, verbose) =>
    p.detail
      ? verbose
        ? diagnostic(`[verbose] ${p.message}`)
        : none()
      : spinner(p.message),
}

// A command that returns a domain failure or cancellation must supply that row.
type TerminalRow<K extends string, T> = [T] extends [never]
  ? { [key in K]?: Row<T> }
  : { [key in K]: Row<T> }
export function commandOutput<O extends AnyOutcome, P = Phase>(
  options: {
    start?: string
    success: Row<Payload<O, "success">>
    rejection?: Row<unknown>
  } & TerminalRow<"failure", Payload<O, "failure">> &
    TerminalRow<"cancelled", Payload<O, "cancelled">> &
    ([P] extends [Phase] ? { progress?: Row<P> } : { progress: Row<P> })
): Matrix<
  Payload<O, "success">,
  Payload<O, "failure">,
  Payload<O, "cancelled">,
  P
> {
  const absent = { text: none, json: none }
  const failures = options.failure ?? absent
  const errors = options.rejection ?? rejected
  return {
    start: {
      json: none,
      text: () => (options.start ? spinner(options.start) : none()),
    },
    progress: options.progress ?? (phaseOutput as Row<P>),
    success: options.success,
    cancelled: options.cancelled ?? absent,
    failure: {
      json: (cause, v) =>
        cause.kind === "result"
          ? failures.json(cause.result, v)
          : errors.json(cause.error, v),
      text: (cause, v) =>
        cause.kind === "result"
          ? failures.text(cause.result, v)
          : errors.text(cause.error, v),
    },
  }
}

export function textOnly<S, F, C, P>(matrix: Matrix<S, F, C, P>) {
  return {
    start: { text: matrix.start.text },
    progress: { text: matrix.progress.text },
    success: { text: matrix.success.text },
    failure: { text: matrix.failure.text },
    cancelled: { text: matrix.cancelled.text },
  }
}
