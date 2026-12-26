# ChatGPT Plan Ops (staging)

This unofficial test build follows the ChatGPT plan feature branch. Its plugin ID is `planops`. It keeps its own tables, provider registrations and settings. The bundled assistant can stay installed. The staging shortcut is Ctrl+Alt+J (Cmd+Alt+J on Mac).

Use a test environment and review the capabilities in [the registry index](staging/index.json) before installing. This is a build of the full assistant, including host and SSH operations. Permissions default to admins. Auto Ops is unpaused. Daily asset collection and automatic annotation default to off. Disable the previous staging plugin before using this one to avoid sharing its shortcut.

## Try it

1. Install the signed package through a Termix custom registry using the raw HTTPS URL of `staging/index.json`. Check the key fingerprint independently. Keep signature enforcement enabled. The registry route works with developer mode off.
2. Enable **ChatGPT Plan Ops (staging)** in server and user settings. Add **ChatGPT plan (preview)** and save a provider.
3. Follow [the sign-in guide](docs/chatgpt.md) from that plugin. Use **Download login helper** or [the staging helper](staging/chatgpt-login.mjs) with Node 24 on the browser computer. The copy in scripts targets the upstream plugin and cannot pair with this build.
4. Open **ChatGPT Plan Ops**, choose your provider and try a short greeting. Check the plan indicator before sending. Account usage or credits may be consumed. See the [Auto Ops and Codex instructions](docs/chatgpt.md#scheduled-tasks-and-incident-response) for unattended investigations and remote coding. Sign out after testing.

## Rebuild

With Node 24 and the dependencies installed via `npm ci`, move the existing staging directory aside and run:

```sh
node scripts/stage-plan.mjs https://example.org/staging/
```

Replace the example base with the HTTPS directory that will serve the output. The script builds a temporary copy, runs the focused provider tests, packs it, signs with a one-time Ed25519 key held in memory and checks tamper rejection. Each build requires a new trust decision. The signature authenticates the package against that build's key. It is not an official Termix signature.
