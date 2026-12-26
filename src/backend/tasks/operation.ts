import type { PluginContext } from "@termix-ssh/plugin-sdk/backend";
import type { AiTasksV1 } from "./types.js";

// Each target comes through the Operations host access check independently.
export function registerInvestigation(ctx: PluginContext, service: AiTasksV1) {
  if (ctx.pluginId === "ai") return;
  ctx.operations.register(ctx.pluginId + ".investigate", {
    async run(input, context) {
      const hostId = context.hostId;
      if (!hostId || !ctx.currentActor() || !(await ctx.rbac.has("ops.use")))
        throw Error("Operator and host required");
      if (context.dryRun)
        return {
          summary: "Would investigate this host. No plan usage.",
          changed: false,
        };
      const timeout = Math.min(
        3600,
        Math.max(30, Number(input.seconds) || 300),
      );
      const result = await service.run({
        automationId: Number(input.automationId) || hostId,
        automationRunId: Number(input.runId) || 0,
        hostIds: [hostId],
        title: String(input.title || "Host investigation"),
        runbook: String(input.runbook || ""),
        autonomy: input.autonomy === "propose" ? "propose" : "report",
        presetId: input.presetId ? String(input.presetId) : undefined,
        trigger: {
          kind: String(input.triggerKind || "automation"),
          hostId,
          summary: String(input.title || "Host investigation"),
          vars: {},
        },
        signal: context.signal,
        deadlineAt: Date.now() + timeout * 1000,
        dryRun: false,
      });
      if (result.status === "failed") throw Error(result.summary);
      return { summary: result.summary, changed: true, data: result.vars };
    },
  });
}
