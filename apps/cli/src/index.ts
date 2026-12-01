import { Command } from "commander"
import pc from "picocolors"
import { readPackageVersion } from "./api/self-version.js"
import {
  loginCommand,
  logoutCommand,
  statusCommand,
} from "./commands/auth/index.js"
import { blockCommand } from "./commands/block.js"
import { blockPublishCommand } from "./commands/block-publish.js"
import { templateCommand } from "./commands/template/index.js"
import { organizationCommand } from "./commands/organization.js"
import { updateCommand } from "./commands/update.js"
import { addCommand } from "./commands/add.js"
import { cacheCommand } from "./commands/cache.js"
import { printError } from "./output/index.js"
import { CliError } from "./errors/index.js"

const program = new Command()
program.configureHelp({
  sortSubcommands: true,
  subcommandTerm: (command) => command.name(),
})

program
  .name("deessejs")
  .description("CLI for the DeesseJS template registry and blocks")
  .version(readPackageVersion(), "-V, --version")
  .option("-v", "output the version number")

program.on("option:v", () => {
  process.stdout.write(`${readPackageVersion()}\n`)
  process.exit(0)
})

program.addCommand(templateCommand)
program.addCommand(blockCommand)
blockCommand.addCommand(blockPublishCommand)
program.addCommand(addCommand)
program.addCommand(cacheCommand)
program.addCommand(organizationCommand)
program.addCommand(updateCommand)

// auth subcommand (the device-authorization flow). Three children: login (request
// device code, open browser, poll), status (print stored
// user identity), logout (sign out + clear local token).
const authCommand = new Command("auth").description(
  "Authenticate this machine against the DeesseJS server"
)
authCommand.configureHelp({ sortSubcommands: true })
authCommand.addCommand(loginCommand)
authCommand.addCommand(statusCommand)
authCommand.addCommand(logoutCommand)
program.addCommand(authCommand)

program.parseAsync(process.argv).catch((err: unknown) => {
  if (err instanceof CliError) {
    printError(err)
    process.exit(err.exitCode())
  }
  // Last-resort error handler. Per-command handlers catch CliError and exit
  // cleanly with the right code. Anything that lands here is an uncaught bug.
  process.stderr.write(
    `${pc.red("Internal error")}: ${err instanceof Error ? err.message : String(err)}\n`
  )
  if (process.env.DEESSEJS_DEBUG) {
    process.stderr.write(
      `\n${err instanceof Error && err.stack ? err.stack : ""}\n`
    )
  }
  process.exit(1)
})
