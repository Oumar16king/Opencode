import { intro, log, outro, spinner } from "@clack/prompts"
import { Effect } from "effect"
import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import path from "node:path"
import { promisify } from "node:util"
import { Commands } from "../commands"
import { Runtime } from "../../framework/runtime"
import { handlePromptErrors } from "../../ui/prompt"
import { OPENCODE_VERSION } from "../../version"

const run = promisify(execFile)

// Vantix Code on Termux is installed from a git checkout (see the `install`
// script at the repository root), so upgrading is a pull plus a dependency
// install in that checkout — never a package-manager/binary swap.
const root = path.resolve(import.meta.dirname, "../../../../../")

export default Runtime.handler(
  Commands.commands.upgrade,
  Effect.fn("cli.upgrade")(function* (_input) {
    intro("Upgrade")

    if (!existsSync(path.join(root, ".git"))) {
      return yield* Effect.fail(
        new Error(
          `Not a git checkout: ${root}\n` +
            "Vantix Code installed from a binary or package cannot self-upgrade this way.\n" +
            "Re-run the Termux install script to update, or clone the repository and run `bun install`.",
        ),
      )
    }

    log.info(`Current version: ${OPENCODE_VERSION}`)
    const progress = spinner()

    progress.start("git pull...")
    const pull = yield* Effect.tryPromise({
      try: () => run("git", ["pull", "--ff-only"], { cwd: root }),
      catch: (error) =>
        new Error(`git pull failed in ${root}: ${error instanceof Error ? error.message : String(error)}`),
    })
    const summary = pull.stdout.trim().split("\n").filter(Boolean).slice(-3).join("\n")
    if (summary) log.message(summary)
    progress.stop("git pull complete")

    progress.start("bun install...")
    yield* Effect.tryPromise({
      try: () => run("bun", ["install"], { cwd: root }),
      catch: (error) =>
        new Error(`bun install failed in ${root}: ${error instanceof Error ? error.message : String(error)}`),
    })
    progress.stop("bun install complete")

    log.info("Restart Vantix Code to use the updated version.")
    outro("Done")
  }, handlePromptErrors),
)
