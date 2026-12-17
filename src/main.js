import {
  addPrompt,
  allTags,
  createPrompt,
  deletePrompt,
  loadPrompts,
  parseTags,
  savePrompts,
  searchPrompts,
  validatePrompt,
} from './prompts.js';

const $ = (sel) => document.querySelector(sel);

const form = $('#prompt-form');
// Look inputs up by id: form.title would return the form's own title attribute.
const titleEl = $('#title');
const bodyEl = $('#body');
const tagsEl = $('#tags');
const errorsEl = $('#form-errors');
const listEl = $('#prompt-list');
const emptyEl = $('#empty');
const countEl = $('#count');
const searchEl = $('#search');
const tagFilterEl = $('#tag-filter');
const toastEl = $('#toast');

let prompts = loadPrompts(window.localStorage);
let toastTimer;

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
}

function persist(next) {
  if (!savePrompts(window.localStorage, next)) {
    toast('Could not save: browser storage is full or disabled.');
    return false;
  }
  prompts = next;
  return true;
}

function renderTagFilter() {
  const current = tagFilterEl.value;
  const tags = allTags(prompts);
  tagFilterEl.replaceChildren(new Option('All tags', ''), ...tags.map((t) => new Option(t, t)));
  tagFilterEl.value = tags.includes(current) ? current : '';
}

// All user text goes through textContent, never innerHTML, so a saved
// prompt containing <script> or HTML can never execute (XSS-safe).
function renderPrompt(p) {
  const li = document.createElement('li');
  li.className = 'prompt card';
  li.dataset.id = p.id;

  const h3 = document.createElement('h3');
  h3.textContent = p.title;

  const pre = document.createElement('pre');
  pre.className = 'prompt-body';
  pre.textContent = p.body;

  const tags = document.createElement('ul');
  tags.className = 'tags';
  for (const t of p.tags) {
    const tag = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag';
    btn.dataset.action = 'filter-tag';
    btn.dataset.tag = t;
    btn.textContent = t;
    tag.append(btn);
    tags.append(tag);
  }

  const actions = document.createElement('div');
  actions.className = 'actions';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.dataset.action = 'copy';
  copyBtn.textContent = 'Copy';
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'danger';
  delBtn.dataset.action = 'delete';
  delBtn.textContent = 'Delete';
  actions.append(copyBtn, delBtn);

  li.append(h3, pre, tags, actions);
  return li;
}

function render() {
  renderTagFilter();
  const visible = searchPrompts(prompts, searchEl.value, tagFilterEl.value);
  listEl.replaceChildren(...visible.map(renderPrompt));
  countEl.textContent = prompts.length ? `(${visible.length} of ${prompts.length})` : '';
  emptyEl.hidden = visible.length > 0;
  emptyEl.textContent = prompts.length
    ? 'No prompts match your search.'
    : 'No prompts yet. Add your first one above.';
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = {
    title: titleEl.value,
    body: bodyEl.value,
    tags: parseTags(tagsEl.value),
  };
  const errors = validatePrompt(input);
  errorsEl.replaceChildren(
    ...errors.map((msg) => {
      const li = document.createElement('li');
      li.textContent = msg;
      return li;
    }),
  );
  if (errors.length) return;

  if (persist(addPrompt(prompts, createPrompt(input)))) {
    form.reset();
    titleEl.focus();
    render();
    toast('Prompt saved.');
  }
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.closest('li.prompt')?.dataset.id;
  const prompt = prompts.find((p) => p.id === id);

  switch (btn.dataset.action) {
    case 'copy':
      try {
        await navigator.clipboard.writeText(prompt.body);
        toast('Copied to clipboard.');
      } catch {
        toast('Copy failed: your browser blocked clipboard access.');
      }
      break;
    case 'delete':
      // Two-step delete: first click arms, second click confirms.
      if (btn.dataset.armed !== 'true') {
        btn.dataset.armed = 'true';
        btn.textContent = 'Confirm delete';
        return;
      }
      if (persist(deletePrompt(prompts, id))) {
        render();
        toast('Prompt deleted.');
      }
      break;
    case 'filter-tag':
      tagFilterEl.value = btn.dataset.tag;
      render();
      break;
  }
});

searchEl.addEventListener('input', render);
tagFilterEl.addEventListener('change', render);

// Keep multiple open tabs in sync.
window.addEventListener('storage', () => {
  prompts = loadPrompts(window.localStorage);
  render();
});

render();
