import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { executeTemplateInit, nextSteps } from "./init.action.js"

const output = commandOutput<OutcomeOf<typeof executeTemplateInit>>({
  success: {
    json: (r) => json(r.payload),
    text: ({ pm, payload, needsInstall }) =>
      text(
        (!pm && !needsInstall
          ? "No package manager detected (no packageManager field or lockfile).\nSkipping install. Install dependencies manually inside the project directory.\n"
          : "") + nextSteps(payload.dir, pm, needsInstall)
      ),
  },
})

export const initCommand = command("init", executeTemplateInit, output)
  .description("Create a project from a template and install dependencies")
  .argument(
    "<slug-or-github-url>",
    "template slug or HTTPS URL to a GitHub repository"
  )
  .option("--pm <name>", "override detected package manager (pnpm|npm|yarn|bun)")
  .option("--dir <path>", "target directory (default: ./<template-name>)")
  .option(
    "--ref <branch>",
    "git ref to use (default: the repository's default branch)"
  )
  .option(
    "--organization <slug>",
    "initialize an organization-owned managed template"
  )
  .option("--no-install", "skip the install step")
  .option("--force", "allow an existing empty target directory")
