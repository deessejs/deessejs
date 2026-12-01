import { command } from "../../../lib/command.js"
import { runVersionBump, versionOutput } from "./shared.js"

export const templateVersionMinorCommand = command(
  "minor",
  () => runVersionBump("minor"),
  versionOutput
).description("Bump the local template version by one minor release")
