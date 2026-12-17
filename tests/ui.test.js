// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../src/prompts.js';

const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');

async function boot() {
  document.documentElement.innerHTML = html;
  vi.resetModules();
  await import('../src/main.js');
}

function addPrompt(title, body, tags = '') {
  document.querySelector('#title').value = title;
  document.querySelector('#body').value = body;
  document.querySelector('#tags').value = tags;
  document.querySelector('#prompt-form').requestSubmit();
}

const titles = () => [...document.querySelectorAll('.prompt h3')].map((h) => h.textContent);

describe('Prompt Library UI', () => {
  beforeEach(async () => {
    localStorage.clear();
    await boot();
  });

  it('shows the empty state on first load', () => {
    expect(document.querySelector('#empty').hidden).toBe(false);
    expect(titles()).toEqual([]);
  });

  it('saves a prompt, persists it, and survives a reload', async () => {
    addPrompt('Code review', 'Review this diff', 'coding');
    expect(titles()).toEqual(['Code review']);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toHaveLength(1);

    await boot();
    expect(titles()).toEqual(['Code review']);
  });

  it('shows validation errors and saves nothing for an empty form', () => {
    addPrompt('', '');
    expect(document.querySelectorAll('#form-errors li')).toHaveLength(2);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('renders user HTML as text, never as markup', () => {
    addPrompt('<img src=x onerror=alert(1)>', '<script>bad()</script>');
    const item = document.querySelector('.prompt');
    expect(item.querySelector('img')).toBeNull();
    expect(item.querySelector('script')).toBeNull();
    expect(item.querySelector('h3').textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('filters by search text and by tag', () => {
    addPrompt('Code review', 'Review this diff', 'coding');
    addPrompt('Blog outline', 'Outline a post', 'writing');

    const search = document.querySelector('#search');
    search.value = 'blog';
    search.dispatchEvent(new Event('input'));
    expect(titles()).toEqual(['Blog outline']);

    search.value = '';
    search.dispatchEvent(new Event('input'));
    document.querySelector('.tag[data-tag="coding"]').click();
    expect(titles()).toEqual(['Code review']);
  });

  it('requires two clicks to delete', () => {
    addPrompt('Temp', 'delete me');
    const del = () => document.querySelector('button[data-action="delete"]');
    del().click();
    expect(titles()).toEqual(['Temp']);
    expect(del().textContent).toBe('Confirm delete');
    del().click();
    expect(titles()).toEqual([]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual([]);
  });

  it('copies the prompt body to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    addPrompt('Copy me', 'the body');
    document.querySelector('button[data-action="copy"]').click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('the body'));
  });
});
