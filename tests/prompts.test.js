import { describe, expect, it } from 'vitest';
import {
  MAX_TAGS,
  MAX_TITLE_LENGTH,
  STORAGE_KEY,
  addPrompt,
  allTags,
  createPrompt,
  deletePrompt,
  loadPrompts,
  parseTags,
  savePrompts,
  searchPrompts,
  validatePrompt,
} from '../src/prompts.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    data,
  };
}

let seq = 0;
const deps = { now: () => '2026-01-01T00:00:00.000Z', makeId: () => `id-${++seq}` };
const make = (title, body, tags = '') => createPrompt({ title, body, tags }, deps);

describe('parseTags', () => {
  it('trims, lower-cases and de-duplicates', () => {
    expect(parseTags(' Coding, review ,CODING,, ')).toEqual(['coding', 'review']);
  });
  it('returns [] for non-string input', () => {
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags(null)).toEqual([]);
  });
  it(`caps at ${MAX_TAGS} tags`, () => {
    const many = Array.from({ length: 15 }, (_, i) => `t${i}`).join(',');
    expect(parseTags(many)).toHaveLength(MAX_TAGS);
  });
});

describe('validatePrompt', () => {
  it('accepts a valid prompt', () => {
    expect(validatePrompt({ title: 'T', body: 'B' })).toEqual([]);
  });
  it('rejects blank or whitespace-only fields', () => {
    expect(validatePrompt({ title: '  ', body: '\n' })).toEqual([
      'Title is required.',
      'Prompt text is required.',
    ]);
  });
  it('rejects missing fields without throwing', () => {
    expect(validatePrompt({})).toHaveLength(2);
  });
  it('rejects an over-long title', () => {
    expect(validatePrompt({ title: 'x'.repeat(MAX_TITLE_LENGTH + 1), body: 'B' })).toHaveLength(1);
  });
});

describe('createPrompt', () => {
  it('builds a trimmed record with id, tags and timestamp', () => {
    const p = createPrompt({ title: ' Review ', body: ' Check this PR ', tags: 'Code, Review' }, {
      now: () => 'NOW',
      makeId: () => 'abc',
    });
    expect(p).toEqual({ id: 'abc', title: 'Review', body: 'Check this PR', tags: ['code', 'review'], createdAt: 'NOW' });
  });
  it('accepts tags as an array', () => {
    expect(make('T', 'B', ['A', 'a', 'b']).tags).toEqual(['a', 'b']);
  });
  it('throws on invalid input', () => {
    expect(() => make('', '')).toThrow('Title is required.');
  });
  it('uses crypto.randomUUID by default', () => {
    const p = createPrompt({ title: 'T', body: 'B' });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('addPrompt / deletePrompt', () => {
  it('adds newest first without mutating the input', () => {
    const a = make('A', 'a');
    const b = make('B', 'b');
    const list = [a];
    const next = addPrompt(list, b);
    expect(next.map((p) => p.title)).toEqual(['B', 'A']);
    expect(list).toHaveLength(1);
  });
  it('deletes by id and ignores unknown ids', () => {
    const a = make('A', 'a');
    const b = make('B', 'b');
    expect(deletePrompt([a, b], a.id)).toEqual([b]);
    expect(deletePrompt([a, b], 'nope')).toEqual([a, b]);
  });
});

describe('searchPrompts', () => {
  const list = [
    make('Code review', 'Review this diff for bugs', 'coding, review'),
    make('Blog outline', 'Outline a post about Rust', 'writing'),
    make('SQL helper', 'Write a query', 'coding'),
  ];

  it('returns everything for an empty query', () => {
    expect(searchPrompts(list, '')).toHaveLength(3);
  });
  it('matches title, body and tags case-insensitively', () => {
    expect(searchPrompts(list, 'RUST').map((p) => p.title)).toEqual(['Blog outline']);
    expect(searchPrompts(list, 'writing').map((p) => p.title)).toEqual(['Blog outline']);
  });
  it('requires every word to match (AND)', () => {
    expect(searchPrompts(list, 'review bugs').map((p) => p.title)).toEqual(['Code review']);
    expect(searchPrompts(list, 'review rust')).toEqual([]);
  });
  it('filters by exact tag', () => {
    expect(searchPrompts(list, '', 'coding').map((p) => p.title)).toEqual(['Code review', 'SQL helper']);
    expect(searchPrompts(list, 'query', 'coding').map((p) => p.title)).toEqual(['SQL helper']);
  });
});

describe('allTags', () => {
  it('returns unique sorted tags', () => {
    expect(allTags([make('A', 'a', 'z, b'), make('B', 'b', 'b, a')])).toEqual(['a', 'b', 'z']);
  });
});

describe('loadPrompts / savePrompts', () => {
  it('round-trips through storage', () => {
    const storage = memoryStorage();
    const list = [make('A', 'a', 'x')];
    expect(savePrompts(storage, list)).toBe(true);
    expect(loadPrompts(storage)).toEqual(list);
  });
  it('returns [] when nothing is stored', () => {
    expect(loadPrompts(memoryStorage())).toEqual([]);
  });
  it('returns [] for corrupt JSON instead of crashing', () => {
    expect(loadPrompts(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual([]);
  });
  it('returns [] when stored value is not an array', () => {
    expect(loadPrompts(memoryStorage({ [STORAGE_KEY]: '{"a":1}' }))).toEqual([]);
  });
  it('drops malformed records but keeps valid ones', () => {
    const good = make('A', 'a');
    const raw = JSON.stringify([good, { id: 1 }, null, { ...good, tags: 'nope' }]);
    expect(loadPrompts(memoryStorage({ [STORAGE_KEY]: raw }))).toEqual([good]);
  });
  it('returns false when storage throws (quota exceeded)', () => {
    const full = {
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };
    expect(savePrompts(full, [])).toBe(false);
  });
});
