# Changelog — Character State

> **English** · [Tiếng Việt](CHANGELOG.vi.md)

All notable changes to this project. Versions match `manifest.json`.

## [3.7.3] — 2026-12-30

- **The clock runs at a believable pace.** The AI is told to count only what its reply covers: about 1–5 minutes for a short exchange, 10–30 for a longer scene, hours only for travel, sleep, waiting or a skip.
- **A reply counts its time once.** When the AI both used the time tool and wrote a time, both were added.
- **Updates in text blocks also work in Storyline chats**, for when function calling is off. Needs Storyline 0.5.3 or newer.
- **An update aimed at your persona's name reaches your sheet.** Without function calling, the AI often wrote the name instead of {{user}} and the change was refused.
- **"Replace everything" can be undone.** Its safety snapshot was taken after the sheet had been cleared, so restoring it brought back an empty sheet.

## [3.7.2] — 2026-12-27

- **The AI sheet designer keeps its custom data.** When the AI drafted a sheet, only the stats were written and the custom part was silently dropped.
- **A custom data update no longer stops halfway.** When the JSON inside the custom text held a plain value where the custom data has an object, the change was applied but its text, history, log and event card were not.
- The code is split into more modules. Prompts, settings and interface are the same.

## [3.7.1] — 2026-12-07

- **Applying a component** works again; it always failed with *Clipboard does not contain a Character State schema* ([issue #1](https://github.com/khangdh0202/SillyTavern-CharacterStats/issues/1)). It adds only the stats the character does not have yet.
- **Select** in the stats editor shows its checkboxes ([issue #2](https://github.com/khangdh0202/SillyTavern-CharacterStats/issues/2)).
- Windows are no longer cut off at the top on screens between 701 and 1000 px wide.
- On phones, all buttons in the sheet header can be reached and the stats editor no longer scrolls sideways.

## [3.7.0] — 2026-12-04

- **Character State in the Extensions panel**, with buttons to open it.
- The current mode (Simple or Advanced) is shown in the sheet header.
- The health light warns when no API is connected.
- Interface polish shared with the other extensions of the suite.

## [3.6.0] — 2026-11-28

- **Health light**: it now follows the current run of problem turns, and **Count again from here** starts a fresh count. *Reconcile sheet* reports its result after the reply.
- The code is split into modules, with no change in behaviour.

## [3.5.0] — 2026-11-28

- **Simple / Advanced interface** — Simple hides the expert controls; everything keeps working in the background. New installs start in Simple, existing users keep Advanced.
- **Story Setup** — pick a genre, choose which sheet everyone in the chat gets, review, start. It writes only to the current chat and takes a snapshot first.

## [3.4.0] — 2026-11-27

- **Model health light** — a dot on the Character Sheet button shows how well the model has followed the update format over the last 20 turns. Its panel lists the problems, and **Reconcile sheet** writes a request into the chat input to bring the sheet up to date (you send it).
- **Tool set** setting — *Lean* (default) no longer offers a tool that another one fully covers. *Full* keeps the previous list.

## [3.3.0] — 2026-11-27

- **Prompt split in two** — rules and stat definitions stay at the start of the prompt and no longer change between turns; current values go in a small block next to the newest message. Nothing is dropped, and group chats keep the single block. *Prompt layout* switches back to Classic.

## [3.2.5] — 2026-11-26

- Event card markers are hidden from the prompt, and fake ones saved in older chats are cleaned up.

## [3.2.4] — 2026-11-26

- Event card markers that the model writes itself are removed, and the model is told that nothing was applied.

## [3.2.3] — 2026-11-15

- The Custom editor has a JSON box for custom data stored apart from the rules text. Broken JSON blocks the save, and emptying the rules text no longer wipes the data.

## [3.2.2] — 2026-11-15

- The AI can add worn and wielded items as equipped.

## [3.2.1] — 2026-11-03

- Character Sheet opens on a filled sheet when the active card's sheet is empty.
- Stat Presets remembers whether the built-in section is folded.

## [3.2.0] — 2026-11-02

- **Built-in presets for 10 genres**, each with a protagonist, a companion and a minor NPC. An empty sheet offers to start from one.

## [3.1.3] — 2026-10-31

- First public release.
