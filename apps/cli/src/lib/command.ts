import { Command } from "commander"
import ora from "ora"
import {
  JSON_AND_TEXT,
  resolveOutputSelection,
  type OutputFormat,
} from "@/output/selection.js"
import {
  transition,
  type Invocation,
  type Matrix,
  type Outcome,
  type Presentation,
  type State,
  type RunningEvent,
} from "@/output/lifecycle.js"
import { printJson } from "@/output/index.js"
import { CliError } from "@/errors/index.js"
import { createAuthenticatedORPCClient, orpc } from "@/api/client.js"
import { signedInToken } from "@/commands/organization/shared.js"

function terminal() {
  let active: ReturnType<typeof ora> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let label = ""
  function stop() {
    clearTimeout(timer)
    timer = undefined
    active?.stop()
    active = undefined
  }
  function write(view: Presentation) {
    if (view.kind === "none") return
    if (view.kind === "spinner") {
      label = view.message
      if (active) active.text = label
      else if (!timer && process.stderr.isTTY && !process.env.CI) {
        timer = setTimeout(() => {
          active = ora({ text: label, stream: process.stderr }).start()
        }, 100)
      }
      return
    }
    stop()
    if (view.kind === "json") printJson(view.value)
    else
      process[view.kind].write(
        view.message.endsWith("\n") ? view.message : view.message + "\n"
      )
  }
  return { write, stop }
}

type TextMatrix<S, F, C, P> = {
  [K in keyof Matrix<S, F, C, P>]: Pick<Matrix<S, F, C, P>[K], "text">
}
type CommandDefinition<A extends unknown[], S, F, C, P> = {
  name: string
  output: Matrix<S, F, C, P> | TextMatrix<S, F, C, P>
  authRequired?: boolean
  handler: (
    invocation: Invocation<P>,
    ...args: A
  ) =>
    | Outcome<NoInfer<S>, NoInfer<F>, NoInfer<C>>
    | Promise<Outcome<NoInfer<S>, NoInfer<F>, NoInfer<C>>>,
}
export function command<A extends unknown[], S, F, C, P>(
  definition: CommandDefinition<A, S, F, C, P>
) {
  const { name, output, handler, authRequired = false } = definition
  const formats: OutputFormat[] = JSON_AND_TEXT.filter((format) =>
    Object.hasOwn(output.success, format)
  )
  const cmd = new Command(name)
    .option("--output <format>", `result format (${formats.join(", ")})`)
    .option("--verbose", "enable diagnostics and default to text output")
  if (formats.includes("json")) cmd.option("--json", "select JSON output")
  return cmd.action(async (...args) => {
    const flags = cmd.opts()
    const { format, verbose } = resolveOutputSelection(
      formats.length === 1
        ? { ...flags, output: flags.output ?? "text" }
        : flags,
      formats
    )
    function render<D>(
      row: {
        text: (data: D, v: boolean) => Presentation
        json?: (data: D, v: boolean) => Presentation
      },
      data: D
    ) {
      const renderer = row[format]
      if (!renderer) throw new Error(`Missing ${format} renderer`)
      io.write(renderer(data, verbose))
    }
    const io = terminal()
    let state: State = transition("idle", "start")
    function advance(event: RunningEvent) {
      if (state !== "running")
        throw new Error(`Command ${name} already finished`)
      state = transition(state, event)
    }
    try {
      render(output.start, undefined)
      let outcome: Outcome<S, F, C>
      try {
        let client: ReturnType<typeof createAuthenticatedORPCClient> | undefined
        outcome = await handler(
          {
            verbose,
            get orpc() {
              if (!authRequired) return orpc
              client ??= createAuthenticatedORPCClient(signedInToken())
              return client
            },
            progress(data) {
              advance("progress")
              render(output.progress, data)
            },
          },
          // Commander appends its own instance after the operation's arguments.
          ...(args.slice(0, -1) as A)
        )
      } catch (error) {
        advance("failure")
        io.stop()
        render(output.failure, { kind: "rejection", error })
        process.exitCode = error instanceof CliError ? error.exitCode() : 1
        return
      }
      advance(outcome.status)
      io.stop()
      if (outcome.status === "failure")
        render(output.failure, { kind: "result", result: outcome.result })
      else if (outcome.status === "cancelled")
        render(output.cancelled, outcome.result)
      else render(output.success, outcome.result)
      process.exitCode = outcome.exitCode
    } finally {
      io.stop()
    }
  })
}
