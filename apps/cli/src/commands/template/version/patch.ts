import { command } from "../../../lib/command.js"
import { runVersionBump, versionOutput } from "./shared.js"

export const templateVersionPatchCommand = command(
  "patch",
  () => runVersionBump("patch"),
  versionOutput
).description("Bump the local template version by one patch release")
