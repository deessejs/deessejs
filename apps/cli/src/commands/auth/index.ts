import { Command } from "commander"
import { loginCommand } from "./login.js"
import { logoutCommand } from "./logout.js"
import { statusCommand } from "./status.js"

export const authCommand = new Command("auth")
  .description("Authenticate this machine against the DeesseJS server")
  .configureHelp({ sortSubcommands: true })
  .addCommand(loginCommand)
  .addCommand(statusCommand)
  .addCommand(logoutCommand)
