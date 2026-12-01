import { Command } from "commander"
import { runVersionBump } from "./shared.js"

export const templateVersionMajorCommand = new Command("major")
  .description("Bump the local template version by one major release")
  .action(() => runVersionBump("major"))
