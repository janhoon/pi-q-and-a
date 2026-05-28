/**
 * ask_user - Single question with inline-editable multiple choice options.
 *
 * UX: ↑↓ navigate, type to refine selected option's draft, Enter commits, Esc cancels.
 * Typing appends to the selected option's label.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Editor, type EditorTheme, Key, matchesKey, Text, truncateToWidth } from "@earendil-works/pi-tui";
import { Type } from "typebox";

interface OptionWithDesc {
	label: string;
	description?: string;
}

interface AskUserDetails {
	question: string;
	options: OptionWithDesc[];
	answer: string | null;
	selectedIndex: number | null;
	selectedLabel: string | null;
	wasEdited: boolean;
	cancelled: boolean;
}

const OptionSchema = Type.Object({
	label: Type.String({ description: "Display label for the option" }),
	description: Type.Optional(Type.String({ description: "Optional explanation shown below the label" })),
});

const AskUserParams = Type.Object({
	question: Type.String({ description: "The question to ask the user" }),
	options: Type.Array(OptionSchema, {
		description: "Multiple choice options; the user can refine any option inline before committing",
		minItems: 1,
	}),
});

export default function askUser(pi: ExtensionAPI) {
	pi.registerTool({
		name: "ask_user",
		label: "Ask User",
		description:
			"Ask the user a single multiple-choice question. Each option can include an explanation. The user selects an option and can type to refine the answer inline before committing.",
		parameters: AskUserParams,

		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			if (!ctx.hasUI) {
				return {
					content: [{ type: "text", text: "Error: UI not available (running in non-interactive mode)" }],
					details: {
						question: params.question,
						options: params.options,
						answer: null,
						selectedIndex: null,
						selectedLabel: null,
						wasEdited: false,
						cancelled: true,
					} satisfies AskUserDetails,
				};
			}

			const result = await ctx.ui.custom<{
				answer: string;
				selectedIndex: number;
				selectedLabel: string;
				wasEdited: boolean;
			} | null>((tui, theme, _kb, done) => {
				let optionIndex = 0;
				const drafts = params.options.map((opt) => opt.label);
				let cachedLines: string[] | undefined;

				const editorTheme: EditorTheme = {
					borderColor: (s) => theme.fg("accent", s),
					selectList: {
						selectedPrefix: (t) => theme.fg("accent", t),
						selectedText: (t) => theme.fg("accent", t),
						description: (t) => theme.fg("muted", t),
						scrollInfo: (t) => theme.fg("dim", t),
						noMatch: (t) => theme.fg("warning", t),
					},
				};
				const editor = new Editor(tui, editorTheme);
				editor.setText(drafts[optionIndex]!);

				function refresh() {
					cachedLines = undefined;
					tui.requestRender();
				}

				function syncEditorToDraft() {
					drafts[optionIndex] = editor.getText();
				}

				function switchOption(newIndex: number) {
					syncEditorToDraft();
					optionIndex = newIndex;
					editor.setText(drafts[optionIndex]!);
				}

				function handleInput(data: string) {
					if (matchesKey(data, Key.up)) {
						switchOption(Math.max(0, optionIndex - 1));
						refresh();
						return;
					}
					if (matchesKey(data, Key.down)) {
						switchOption(Math.min(params.options.length - 1, optionIndex + 1));
						refresh();
						return;
					}
					if (matchesKey(data, Key.escape)) {
						done(null);
						return;
					}
					if (matchesKey(data, Key.enter)) {
						syncEditorToDraft();
						const selected = params.options[optionIndex]!;
						const draft = drafts[optionIndex]!.trim();
						if (!draft) {
							return;
						}
						done({
							answer: draft,
							selectedIndex: optionIndex,
							selectedLabel: selected.label,
							wasEdited: draft !== selected.label,
						});
						return;
					}

					editor.handleInput(data);
					syncEditorToDraft();
					refresh();
				}

				function render(width: number): string[] {
					if (cachedLines) return cachedLines;

					const lines: string[] = [];
					const add = (s: string) => lines.push(truncateToWidth(s, width));

					add(theme.fg("accent", "─".repeat(width)));
					add(theme.fg("text", ` ${params.question}`));
					lines.push("");

					for (let i = 0; i < params.options.length; i++) {
						const opt = params.options[i]!;
						const selected = i === optionIndex;
						const draft = selected ? editor.getText() : drafts[i]!;
						const prefix = selected ? theme.fg("accent", "> ") : "  ";
						const edited = draft !== opt.label;
						const marker = selected && edited ? " ✎" : "";

						if (selected) {
							add(prefix + theme.fg("accent", `${i + 1}. ${draft}${marker}`));
						} else {
							const rowText = edited ? draft : opt.label;
							add(`  ${theme.fg("text", `${i + 1}. ${rowText}`)}`);
						}

						if (opt.description) {
							add(`     ${theme.fg("muted", opt.description)}`);
						}
					}

					lines.push("");
					add(theme.fg("dim", " ↑↓ navigate • type to edit • Enter to commit • Esc to cancel"));
					add(theme.fg("accent", "─".repeat(width)));

					cachedLines = lines;
					return lines;
				}

				return {
					render,
					invalidate: () => {
						cachedLines = undefined;
					},
					handleInput,
				};
			});

			if (!result) {
				return {
					content: [{ type: "text", text: "User cancelled the question" }],
					details: {
						question: params.question,
						options: params.options,
						answer: null,
						selectedIndex: null,
						selectedLabel: null,
						wasEdited: false,
						cancelled: true,
					} satisfies AskUserDetails,
				};
			}

			const summary = result.wasEdited
				? `User chose option ${result.selectedIndex + 1} and edited the answer: ${result.answer}`
				: `User chose: ${result.selectedIndex + 1}. ${result.answer}`;

			return {
				content: [{ type: "text", text: summary }],
				details: {
					question: params.question,
					options: params.options,
					answer: result.answer,
					selectedIndex: result.selectedIndex,
					selectedLabel: result.selectedLabel,
					wasEdited: result.wasEdited,
					cancelled: false,
				} satisfies AskUserDetails,
			};
		},

		renderCall(args, theme, _context) {
			let text = theme.fg("toolTitle", theme.bold("ask_user ")) + theme.fg("muted", String(args.question ?? ""));
			const opts = Array.isArray(args.options) ? (args.options as OptionWithDesc[]) : [];
			if (opts.length) {
				const numbered = opts.map((o, i) => `${i + 1}. ${o.label}`);
				text += `\n${theme.fg("dim", `  Options: ${numbered.join(", ")}`)}`;
			}
			return new Text(text, 0, 0);
		},

		renderResult(result, _options, theme, _context) {
			const details = result.details as AskUserDetails | undefined;
			if (!details) {
				const text = result.content[0];
				return new Text(text?.type === "text" ? text.text : "", 0, 0);
			}

			if (details.cancelled || details.answer === null) {
				return new Text(theme.fg("warning", "Cancelled"), 0, 0);
			}

			const prefix = theme.fg("success", "✓ ");
			if (details.wasEdited) {
				return new Text(
					prefix +
						theme.fg("muted", `(edited from "${details.selectedLabel}") `) +
						theme.fg("accent", details.answer),
					0,
					0,
				);
			}

			return new Text(
				prefix + theme.fg("accent", `${details.selectedIndex! + 1}. ${details.answer}`),
				0,
				0,
			);
		},
	});
}
