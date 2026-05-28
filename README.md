# pi-q-and-a

A [Pi](https://github.com/earendil-works/pi-coding-agent) package that adds an **`ask_user` tool**: one multiple-choice question at a time in the terminal, with **inline answer editing** before the response is sent back.

Instead of forcing a rigid pick-or-type flow, users can highlight an option, refine the text in place, and commit when ready. Agents get structured metadata about what was chosen and whether the answer was edited.

## Why this exists

Pi agents often need a human decision mid-task: auth approach, deployment target, bug reproduction steps, and so on. Plain text prompts work, but multiple-choice with explanations helps the agent frame tradeoffs clearly.

This extension adds a TUI where:

- Each option can include a short **description** (the agent's recommendation or context).
- The user **selects with ↑↓** and **types to edit** the highlighted option before committing.
- **Enter** sends the final answer; **Esc** cancels.

## Features

- Single-question `ask_user` tool for agents
- Options shaped as `{ label, description? }`
- Inline editing on the selected row (no separate review screen)
- Rich tool result: `answer`, `selectedIndex`, `selectedLabel`, `wasEdited`, `cancelled`
- Built on Pi's `ctx.ui.custom` and `Editor` from `@earendil-works/pi-tui`

## Requirements

- [Pi coding agent](https://www.npmjs.com/package/@earendil-works/pi-coding-agent) installed and on your `PATH`
- An interactive terminal session (the tool returns an error in non-interactive mode)

## Installation

### Recommended — install as a Pi package

```bash
# Global (available in all projects)
pi install git:github.com/janhoon/pi-q-and-a@v0.1.0

# Project-local (shared via .pi/settings.json)
pi install -l git:github.com/janhoon/pi-q-and-a@v0.1.0
```

After installing, start Pi and run `/tools` to enable **ask_user**.

### Try without installing

```bash
pi -e git:github.com/janhoon/pi-q-and-a
```

The `-e` flag loads the package for the current session only.

### Local development checkout

```bash
git clone https://github.com/janhoon/pi-q-and-a.git
cd pi-q-and-a
npm install
pi install .
pi
```

Or load the extension directly:

```bash
pi -e ./extensions/ask_user/index.ts
```

## Enable the tool

New tools are disabled by default. After installation:

1. Start Pi (or run `/reload` if already running).
2. Run `/tools` and enable **ask_user**.
3. Ask your agent to use it when it needs a decision from you.

## Usage

### Agent tool call

```json
{
  "question": "How should we handle authentication?",
  "options": [
    {
      "label": "Session cookies",
      "description": "Simple, works with existing SSR"
    },
    {
      "label": "JWT in header",
      "description": "Stateless, API-friendly"
    }
  ]
}
```

### Keyboard UX

| Key | Action |
|-----|--------|
| **↑ / ↓** | Move selection between options |
| **Type** | Edit the highlighted option's draft text |
| **Backspace** | Delete characters from the draft |
| **Enter** | Commit the current draft to the agent |
| **Esc** | Cancel (`answer: null`, `cancelled: true`) |

When you switch options with ↑↓, each option keeps its own draft. Edited options show a ✎ marker on the selected row.

### Tool result

```json
{
  "question": "How should we handle authentication?",
  "answer": "JWT in header with refresh tokens",
  "selectedIndex": 1,
  "selectedLabel": "JWT in header",
  "wasEdited": true,
  "cancelled": false
}
```

- **`wasEdited: false`** — user committed the option label unchanged.
- **`wasEdited: true`** — user refined the text before committing.
- **`cancelled: true`** — user pressed Esc; `answer` is `null`.

## Project layout

```
extensions/ask_user/index.ts   # Extension entry point
package.json                   # Pi package manifest
tsconfig.json                  # TypeScript config for IDE/typecheck
README.md
LICENSE
```

## Development

1. Clone the repo and run `npm install` (installs peer deps for IDE support).
2. Edit `extensions/ask_user/index.ts`.
3. Run `/reload` in Pi to pick up changes.

To test from the repo root:

```bash
pi -e .
```

## Publishing

Tag releases so `pi install git:...@vX.Y.Z` pins cleanly:

```bash
git tag v0.1.0
git push origin v0.1.0
```

To publish to npm, set the package name in `package.json` and run `npm publish`. Users can then install with `pi install npm:pi-q-and-a`.

## Roadmap

- Multi-question batch flow (tabbed UI, same inline-edit model per question)
- Optional stable `value` field per option for agent logic vs display text

## License

MIT
