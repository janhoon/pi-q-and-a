# pi-q-and-a

A [Pi](https://github.com/earendil-works/pi-coding-agent) extension that lets agents ask **one multiple-choice question at a time** in the terminal, with **inline answer editing** before the response is sent back.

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

### Option A — clone into a project

```bash
git clone https://github.com/YOUR_USERNAME/pi-q-and-a.git
cd pi-q-and-a
pi
```

Pi loads extensions from `.pi/extensions/` automatically when you start from this directory.

### Option B — copy into an existing project

```bash
mkdir -p /path/to/your/project/.pi/extensions/ask_user
cp .pi/extensions/ask_user/index.ts /path/to/your/project/.pi/extensions/ask_user/
```

Then start Pi from that project directory (or run `/reload`).

### Option C — load explicitly

```bash
pi -e .pi/extensions/ask_user/index.ts
```

## Enable the tool

1. Start Pi from the project directory.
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
.pi/extensions/ask_user/index.ts   # Extension entry point
README.md                          # This file
```

## Development

The extension is a single TypeScript file registered with Pi's extension API. After editing `index.ts`, run `/reload` in Pi to pick up changes.

## Roadmap

- Multi-question batch flow (tabbed UI, same inline-edit model per question)
- Optional stable `value` field per option for agent logic vs display text

## License

MIT
