import { Command } from "commander"
import { runVersionBump } from "./shared.js"

export const templateVersionPatchCommand = new Command("patch")
  .description("Bump the local template version by one patch release")
  .action(() => runVersionBump("patch"))
