import { command } from "../../../lib/command.js"
import { runVersionBump, versionOutput } from "./shared.js"

export const templateVersionMajorCommand = command(
  "major",
  () => runVersionBump("major"),
  versionOutput
).description("Bump the local template version by one major release")
