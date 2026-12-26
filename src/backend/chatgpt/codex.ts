import type { ProviderConfig } from "../providers/types.js";
import { resource } from "./oauth.js";

// Codex only knows the per-session reverse tunnel credential. Do not copy
// arbitrary destinations, headers or state references from the remote host.
export async function forwardCodex(
  config: ProviderConfig,
  model: string,
  path: string,
  method: string,
  body: string,
  signal: AbortSignal,
) {
  if (path !== "/responses" || method !== "POST" || !config.pausePlan)
    throw Error("Unsupported plan request");
  const request = JSON.parse(body);
  if (
    request.model !== model ||
    !Array.isArray(request.input) ||
    request.previous_response_id ||
    request.conversation
  )
    throw Error("Expected a complete Codex request for this session model");
  const payload: Record<string, unknown> = {
    model,
    input: request.input,
    store: false,
    stream: true,
  };
  for (const key of [
    "instructions",
    "tools",
    "tool_choice",
    "parallel_tool_calls",
    "reasoning",
    "include",
    "text",
    "prompt_cache_key",
  ])
    if (request[key] !== undefined) payload[key] = request[key];
  const response = await config.fetch(resource + "/responses", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    if (err?.error?.code === "subscription_sharing_usage_limit_exceeded")
      await config.pausePlan();
    return Response.json(
      {
        error: {
          message:
            "ChatGPT plan request failed. Check model, tools and usage in Termix.",
        },
      },
      { status: response.status },
    );
  }
  return response;
}
