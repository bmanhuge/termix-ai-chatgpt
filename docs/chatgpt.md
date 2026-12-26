---
title: ChatGPT plan preview
---

Use an eligible account with [Sign in with ChatGPT](https://developers.openai.com/siwc/token-sharing-open-source). This provider uses your ChatGPT plan and potentially your credits, depending on [your usage settings](https://chatgpt.com/settings/usage). It never falls back to API billing. Availability depends on OpenAI, your workspace and regional policy.

## Connect from Windows

Use Termix 26.12.0 or later over trusted HTTPS in a current browser. Use a server you trust to store your renewable session. Enable AI Assistant globally and for your own user. You need assistant access and permission to manage providers. Applying a change requires proposal approval permission and access to the underlying operation. Command proposals also require shell permission.

1. In **Settings → AI Assistant → Providers**, add **ChatGPT plan (preview)**. Give this account or workspace a unique label and save.
2. Select **Download login helper**. The same standalone file is in `scripts/chatgpt-login.mjs` in the matching source. Review it before running. Install Node.js 24 on the computer with your browser.
3. Select **Continue with ChatGPT**. In PowerShell, from the download directory, run `node .\chatgpt-login.mjs`. Enter your trusted Termix HTTPS base URL, including any deployment prefix, and the pairing ticket shown in your own settings. For a CA trusted by Windows, Node 24 supports `node --use-system-ca .\chatgpt-login.mjs`.
4. The helper opens OpenAI in the default browser. Check the account and approve plan access. After the loopback redirect, enter the helper’s confirmation in that same settings panel and choose **Finish sign-in**. Complete pairing within five minutes. Never share either pairing code or paste OAuth tokens, API keys or callback URLs.
5. Choose a default model from the account catalog. In the **AI** tab or floating assistant, explicitly select the labeled provider. Look for **Using ChatGPT plan** before sending. Start a new conversation if you want to exclude an earlier conversation’s history.

Prompts, conversation history and tool results go to OpenAI. Termix retains conversation history. Read tools can send host details, snippets and automation definitions. Keep credentials out of these fields and prompts. The plan provider excludes the command history tool. Review each proposed action and its target before approving it. A failed or interrupted action may have had partial effects. Check the target before requesting another attempt. A message may use up to eight model turns. The interactive plan chat excludes automatic compaction, direct CLI and shell execution and the separate terminal side panel. Stop the run before closing the panel. The upstream sandbox can buffer streamed replies and delay cancellation of an in-flight call.

## Scheduled tasks and incident response

In **ChatGPT Plan Ops → Auto Ops**, explicitly choose your labeled ChatGPT provider and use its default model. This allows unattended use of that plan. A signed-out, paused or unavailable plan stops the task. Automatic provider selection skips ChatGPT.

Choose a scheduled preset such as Daily patrol or an event preset such as host-down triage. Check the trigger, runbook, and target hosts before enabling it. An automation runs one investigation per selected host. Report mode permits read-only investigation. Propose mode also prepares changes for approval. Task budgets and rate limits apply. An operation dry run spends no plan usage.

For a custom automation, use **Investigate with ChatGPT Plan Ops** as the action. Select hosts and supply a runbook. The bundled AI task step targets the original assistant. Existing automations are unchanged.

## Remote coding with Codex

Enable the staging assistant in the target host settings, open the host's coding agents, choose **Codex**, select the plan provider, and review the model and absolute working directory. Use a trusted host with the Codex runtime, Node.js and SSH loopback forwarding. The remote runtime receives a temporary proxy credential scoped to this session. Termix handles OAuth renewal. The agent can read and modify files as the SSH user. Review command approvals and stop the session when finished.

Codex uses the streaming Responses protocol. Pi, Claude Code and OpenCode use other protocols in this plugin. Plan usage is unavailable for those runtimes. See [preview limits](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations) for unsupported tools and input fields.

## Manage access

- Add a separate provider for each registration. To reconnect, use **Continue with ChatGPT** on the existing label and choose the same account. If plan permission is disabled, repeat sign-in to grant it. A declined attempt leaves the previous session unchanged.
- At a plan or app limit, use **Manage usage**. Check any credit spending options, then choose **Resume plan usage** in settings when ready. Temporary failures require a manual retry.
- **Sign out** attempts remote revocation, clears local tokens and keeps the account mapping for reauthorization. Removing the provider also removes the mapping. If revocation cannot be confirmed, disconnect in ChatGPT settings. Disconnect there too if you suspect exposure.
- The helper listens only on a temporary IPv4 loopback port. Its public relay accepts a time-limited ticket and callback. Completing the exchange also requires the signed-in user and the helper confirmation. Keep the settings panel open. A restart or an expired ticket requires a fresh pairing. Keep request bodies and callback URLs out of proxy logs. Preserve browser Fetch Metadata headers. Route pairing requests to one plugin process.
- Keep the plugin data directory persistent. It holds the opaque host ID and per-provider lock directories. Tokens live separately in Termix’s encrypted per-user secret store and do not sync. After a crash, an administrator may remove an abandoned empty `chatgpt-<id>.lock` directory only after stopping all plugin workers. Sign in again if rotation was interrupted.

## Test

Run `npm test -- tests/backend/chatgpt.test.ts tests/frontend/AiProviderSettings.test.tsx tests/frontend/assistant-provider.test.ts` with the development dependencies installed. These tests use synthetic signing keys, mock OpenAI responses and local HTTP listeners. For a manual acceptance check on an isolated instance, connect, check the model list and send a short greeting. Ask for a sample change, inspect and reject its proposal, then sign out and verify another send is blocked. Live requests may spend plan usage or credits.
