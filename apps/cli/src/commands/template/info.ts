import { command } from "../../lib/command.js"
import { executeTemplateInfo } from "./info.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatTemplateInfo } from "../../output/table.js"
const output = commandOutput<OutcomeOf<typeof executeTemplateInfo>>({
  start: "Fetching template details...",
  success: {
    json: ({ info }) =>
      json({
        descriptor: info.descriptor,
        source: info.source,
        ...(info.preview ? { previewImageUrl: info.preview } : {}),
      }),
    text: ({ info, installCommand }) =>
      text(
        formatTemplateInfo(info.descriptor, info.source) +
          (info.preview ? `Preview: ${info.preview}\n` : "") +
          "\nInstall: " +
          installCommand
      ),
  },
})

export const infoCommand = command("info", executeTemplateInfo, output)
  .description("Show details for one template")
  .argument(
    "<slug-or-github-url>",
    "template slug or HTTPS URL to a GitHub repository"
  )
  .option(
    "--ref <branch>",
    "Git ref to inspect (default: the repository's default branch)"
  )
  .option("--refresh", "Bypass and refresh the local catalog cache")
