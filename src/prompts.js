/**
 * Core prompt-library logic. Pure functions only: no DOM, no globals.
 * Every function returns a new array/object and never mutates its input,
 * which keeps the UI predictable and makes the logic easy to unit test.
 */

export const STORAGE_KEY = 'prompt-library:v1';
export const MAX_TITLE_LENGTH = 120;
export const MAX_BODY_LENGTH = 20000;
export const MAX_TAGS = 10;

/**
 * Turn "Coding, review ,coding" into ["coding", "review"].
 * Tags are trimmed, lower-cased, de-duplicated and capped at MAX_TAGS.
 */
export function parseTags(input) {
  if (typeof input !== 'string') return [];
  const seen = new Set();
  for (const raw of input.split(',')) {
    const tag = raw.trim().toLowerCase();
    if (tag) seen.add(tag);
  }
  return [...seen].slice(0, MAX_TAGS);
}

/** Returns a list of human-readable errors. Empty list means valid. */
export function validatePrompt({ title, body }) {
  const errors = [];
  const t = (title ?? '').trim();
  const b = (body ?? '').trim();
  if (!t) errors.push('Title is required.');
  if (t.length > MAX_TITLE_LENGTH) errors.push(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  if (!b) errors.push('Prompt text is required.');
  if (b.length > MAX_BODY_LENGTH) errors.push(`Prompt text must be ${MAX_BODY_LENGTH} characters or fewer.`);
  return errors;
}

/**
 * Build a new prompt record. Throws if the input is invalid, so callers
 * must validate first (the UI does) or handle the error.
 * `now` and `makeId` are injectable so tests are deterministic.
 */
export function createPrompt(
  { title, body, tags },
  { now = () => new Date().toISOString(), makeId = () => crypto.randomUUID() } = {},
) {
  const errors = validatePrompt({ title, body });
  if (errors.length) throw new Error(errors.join(' '));
  return {
    id: makeId(),
    title: title.trim(),
    body: body.trim(),
    tags: Array.isArray(tags) ? parseTags(tags.join(',')) : parseTags(tags),
    createdAt: now(),
  };
}

/** Newest first. */
export function addPrompt(prompts, prompt) {
  return [prompt, ...prompts];
}

export function deletePrompt(prompts, id) {
  return prompts.filter((p) => p.id !== id);
}

/**
 * Case-insensitive search across title, body and tags.
 * Every whitespace-separated word must match somewhere (AND semantics).
 * An optional tag filter narrows to prompts carrying that exact tag.
 */
export function searchPrompts(prompts, query = '', tag = '') {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const wantedTag = tag.trim().toLowerCase();
  return prompts.filter((p) => {
    if (wantedTag && !p.tags.includes(wantedTag)) return false;
    if (!words.length) return true;
    const haystack = `${p.title}\n${p.body}\n${p.tags.join(' ')}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** Sorted list of every tag in use, for the tag filter dropdown. */
export function allTags(prompts) {
  return [...new Set(prompts.flatMap((p) => p.tags))].sort();
}

function isValidRecord(p) {
  return (
    p !== null &&
    typeof p === 'object' &&
    typeof p.id === 'string' &&
    typeof p.title === 'string' &&
    typeof p.body === 'string' &&
    Array.isArray(p.tags) &&
    p.tags.every((t) => typeof t === 'string') &&
    typeof p.createdAt === 'string'
  );
}

/**
 * Read prompts from a Storage-like object (localStorage in the browser).
 * Corrupt or tampered data never crashes the app: bad JSON yields [],
 * and malformed records are dropped.
 */
export function loadPrompts(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidRecord) : [];
  } catch {
    return [];
  }
}

/**
 * Persist prompts. Returns true on success, false if the browser refused
 * (quota exceeded, storage disabled in private mode, etc.).
 */
export function savePrompts(storage, prompts) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(prompts));
    return true;
  } catch {
    return false;
  }
}
