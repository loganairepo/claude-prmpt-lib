# Prompt Library: Specification

## Problem
Good prompts get lost in chat history and scattered notes. I need one place to save, find and reuse them in seconds.

## Users
One person (me), on desktop or mobile browser. No accounts.

## Scope (v1)
| # | Requirement | Acceptance criteria |
|---|---|---|
| R1 | Add a prompt | Title and prompt text are required (trimmed, non-empty). Title ≤ 120 chars, text ≤ 20,000 chars. Optional comma-separated tags, normalised to lower case, de-duplicated, max 10. Invalid input shows errors and saves nothing. |
| R2 | List prompts | Newest first. Shows title, full text, tags. Empty state message when there are none. |
| R3 | Search | One box, case-insensitive, matches title, text and tags. Multiple words must all match. Updates as you type. |
| R4 | Filter by tag | Dropdown of all tags in use. Clicking a tag chip applies that filter. Combines with search. |
| R5 | Copy | One click copies the prompt text to the clipboard and confirms. Shows an error if the browser blocks it. |
| R6 | Delete | Two-click confirm (Delete, then Confirm delete). No accidental loss. |
| R7 | Persist | Data survives reload via `localStorage`. Corrupt stored data never crashes the app. Storage-full errors are reported, not swallowed. |

## Non-functional
- **Security:** user text is rendered with `textContent` only. Saved HTML/script never executes.
- **Accessibility:** labelled inputs, keyboard usable, visible focus, live region for status messages, respects dark mode and reduced motion.
- **Quality gate:** lint + unit tests + UI tests + build must pass in CI before merge.
- **Hosting:** static files on GitHub Pages. No backend, no cost.

## Out of scope (v1)
Editing prompts, sync across devices, import/export, accounts. Candidates for later changes.

## Known limitation
Data lives in one browser on one device. Clearing site data deletes it.
