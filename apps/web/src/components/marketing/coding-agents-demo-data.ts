export type MessageTurn = {
  id: string
  kind: "message"
  role: "user" | "agent"
  text: string
}

export type CliTurn = {
  id: string
  kind: "cli"
  command: string
  output: ReadonlyArray<string>
}

export type Turn = MessageTurn | CliTurn

export type Scenario = {
  id: string
  title: string
  summary: string
  turns: ReadonlyArray<Turn>
}

export const CYCLE_MS = 8000

export const SCENARIOS: ReadonlyArray<Scenario> = [
  {
    id: "initialize",
    title: "Initialize a template",
    summary:
      "The agent reads AGENTS.md at the root, picks the right template, and runs the init for you. You start the dev server from a clean checkout.",
    turns: [
      {
        id: "initialize-user-1",
        kind: "message",
        role: "user",
        text: "Initialize a saas-starter template from the registry.",
      },
      {
        id: "initialize-agent-1",
        kind: "message",
        role: "agent",
        text: "Reading the registry, detecting your package manager. Here's the plan: clone the template, detect your package manager, install dependencies.",
      },
      {
        id: "initialize-cli-1",
        kind: "cli",
        command: "deessejs init saas-starter",
        output: [
          "Cloned into ./saas-starter",
          "Detected package manager: pnpm",
          "Installed 487 packages",
        ],
      },
      {
        id: "initialize-agent-2",
        kind: "message",
        role: "agent",
        text: "Project ready. Run pnpm dev to start the server.",
      },
    ],
  },
  {
    id: "observability",
    title: "Add observability",
    summary:
      "Ask for traces, logs, and metrics in plain language. The agent wires the contract end-to-end without you touching a config file.",
    turns: [
      {
        id: "observability-user-1",
        kind: "message",
        role: "user",
        text: "Now add observability to it.",
      },
      {
        id: "observability-agent-1",
        kind: "message",
        role: "agent",
        text: "Setting up the observability contract. Initialised Drizzle adapter, traces + logs + metrics. Wiring Sentry to Next.js and Better Stack to dashboards.",
      },
      {
        id: "observability-cli-1",
        kind: "cli",
        command: "deessejs block add observability --target web",
        output: [
          "Added observability contract",
          "Configured Sentry for Next.js",
          "Added Better Stack dashboard",
        ],
      },
      {
        id: "observability-agent-2",
        kind: "message",
        role: "agent",
        text: "Observability is configured. The project is ready to run.",
      },
    ],
  },
  {
    id: "swap-contract",
    title: "Swap a contract",
    summary:
      "Migrate off Better Auth to Clerk mid-project without rewriting call sites. The agent reads the contract, verifies the new provider, and swaps the adapter.",
    turns: [
      {
        id: "swap-user-1",
        kind: "message",
        role: "user",
        text: "Swap the auth provider from Better Auth to Clerk.",
      },
      {
        id: "swap-agent-1",
        kind: "message",
        role: "agent",
        text: "Reading the auth contract. Verifying Clerk covers the same surface (sessions, organizations, invitations, OAuth). Wiring the Clerk adapter and updating AGENTS.md.",
      },
      {
        id: "swap-cli-1",
        kind: "cli",
        command: "deessejs swap auth --from better-auth --to clerk",
        output: [
          "Read auth contract from registry",
          "Replaced Better Auth adapter with Clerk",
          "Updated AGENTS.md and MCP manifest",
          "No call sites changed",
        ],
      },
      {
        id: "swap-agent-2",
        kind: "message",
        role: "agent",
        text: "Done. Sign-in, sessions, and orgs still work the same way from the call sites.",
      },
    ],
  },
]

