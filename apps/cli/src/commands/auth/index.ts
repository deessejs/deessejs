import { Command } from "commander"
import { loginCommand } from "@/commands/auth/login.js"
import { logoutCommand } from "@/commands/auth/logout.js"
import { statusCommand } from "@/commands/auth/status.js"

export const authCommand = new Command("auth")
  .description("Authenticate this machine against the DeesseJS server")
  .configureHelp({ sortSubcommands: true })
  .addCommand(loginCommand)
  .addCommand(statusCommand)
  .addCommand(logoutCommand)
