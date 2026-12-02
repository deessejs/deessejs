import { Command } from "commander"
import { runVersionBump } from "./shared.js"

export const templateVersionMinorCommand = new Command("minor")
  .description("Bump the local template version by one minor release")
  .action(() => runVersionBump("minor"))
