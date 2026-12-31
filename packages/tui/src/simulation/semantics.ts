import type { Renderable } from "@opentui/core"

// Local no-op stand-in: the simulation frontend was removed in Vantix Code,
// but permission components still annotate renderables with semantics.
const bind = (_definition: () => Record<string, unknown>) => (_renderable: Renderable) => {}

export const SimulationSemantics = { bind }
