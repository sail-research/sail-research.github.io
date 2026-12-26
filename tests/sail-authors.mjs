import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const waitFor = async (test) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (test()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('Timed out waiting for the interface');
};
const authors = ['Alice Member', 'Dr. Bob Visitor', 'Prof. Kok-Seng Wong'];
const paper = { id: 'paper-1', title: 'Test paper', authors, year: 2027, venue: 'AAMAS', status: 'accepted', type: 'conference', is_published: true, updated_at: '2026-01-01T00:00:00Z', sail_authors: null, corresponding_authors: null };
const second = { ...paper, id: 'paper-2', title: 'Second paper', sail_authors: [], corresponding_authors: [] };
const rows = {
  cms_admins: [{ auth_user_id: 'admin-1', role: 'editor' }],
  cms_news: [], cms_publications: [paper, second],
  lab_members: [{ id: 'a', name: 'Alice Member', status: 'active', group_key: 'phd' }, { id: 'k', name: 'Kok-Seng Wong', status: 'active', group_key: 'professors' }],
  cms_teaching_overview: [], cms_course_catalog: [], cms_course_offerings: [], cms_capstone_projects: [], cms_page_sections: [],
};
let conflict = false;
const client = {
  auth: { getSession: async () => ({ data: { session: { user: { id: 'admin-1', email: 'editor@example.org' } } }, error: null }), onAuthStateChange() {} },
  from(table) {
    const query = { payload: null, filters: [], select() { return this; }, order() { return this; }, eq(key, value) { this.filters.push([key, value]); return this; }, update(payload) { this.payload = payload; return this; },
      result() {
        const matches = (rows[table] || []).filter((row) => this.filters.every(([key, value]) => row[key] === value));
        if (this.payload) {
          if (conflict) return { data: null, error: null };
          if (matches[0]) Object.assign(matches[0], this.payload, { updated_at: '2026-02-01T00:00:00Z' });
        }
        return { data: matches, error: null };
      },
      async maybeSingle() { const result = this.result(); return { ...result, data: result.data?.[0] || null }; },
      then(resolve, reject) { return Promise.resolve(this.result()).then(resolve, reject); },
    };
    return query;
  },
};
const admin = new JSDOM(fs.readFileSync('dist/admin/index.html', 'utf8'), { url: 'https://example.org/admin/#sail-authors', runScripts: 'outside-only' });
const { window } = admin;
window.SAIL_CMS_CONFIG = { supabaseUrl: 'https://example.org', supabasePublishableKey: 'public', adminUsername: 'editor', adminAuthEmail: 'editor@example.org' };
window.SAIL_CMS_AUTHOR_ROLES = { correspondingAuthors: { 'Test paper': ['Kok-Seng Wong'] } };
window.testClient = client;
window.eval(fs.readFileSync('public/scripts/admin-cms.js', 'utf8').replace(/^import .*?;\s*/, 'const createClient = () => window.testClient;\n'));
await waitFor(() => !window.document.querySelector('[data-cms-panel="dashboard"]').hidden);
await waitFor(() => window.document.querySelectorAll('[data-sail-author-card]').length === 2);
assert.equal(window.document.querySelector('[data-cms-view="sail-authors"]').hidden, false);
const forms = [...window.document.querySelectorAll('[data-sail-authors-form]')];
const sailGroup = forms[0].querySelector('[data-author-role-group="sail"]');
const correspondingGroup = forms[0].querySelector('[data-author-role-group="corresponding"]');
const inputs = [...sailGroup.querySelectorAll('input')];
const corresponding = [...correspondingGroup.querySelectorAll('input')];
assert.deepEqual(inputs.map((input) => input.checked), [true, false, true], 'Auto suggestions match the live member list');
assert.deepEqual(corresponding.map((input) => input.checked), [false, false, true], 'Original corresponding author is preselected');
assert.equal(forms[0].querySelector('.cms-sail-author-option span').textContent, 'Alice Member');
assert.deepEqual([...sailGroup.querySelectorAll('.cms-sail-author-option span')].map((span) => span.textContent), ['Alice Member', 'Bob Visitor', 'Kok-Seng Wong'], 'Titles are removed from visible names');
assert.equal(inputs[1].value, 'Dr. Bob Visitor', 'Underlying author identity is preserved');
assert.equal(forms[1].querySelectorAll('input:checked').length, 0, 'Explicit empty selections stay empty');
inputs[1].checked = true;
inputs[1].dispatchEvent(new window.Event('change', { bubbles: true }));
corresponding[0].checked = true; corresponding[2].checked = false;
corresponding[0].dispatchEvent(new window.Event('change', { bubbles: true }));
forms[0].dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: correspondingGroup.querySelector('[data-author-action="save"]') }));
await waitFor(() => correspondingGroup.querySelector('[role="status"]').textContent.startsWith('Saved'));
assert.deepEqual(Array.from(paper.corresponding_authors), ['Alice Member']);
assert.equal(paper.sail_authors, null, 'Saving corresponding authors does not freeze SAIL membership');
assert.equal(inputs[1].checked, true, 'Unsaved SAIL choices stay visible while saving corresponding authors');
inputs[0].checked = false; inputs[1].checked = true;
inputs[1].dispatchEvent(new window.Event('change', { bubbles: true }));
assert.match(sailGroup.querySelector('[role="status"]').textContent, /Unsaved/);
forms[0].dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await waitFor(() => sailGroup.querySelector('[role="status"]').textContent.startsWith('Saved'));
assert.deepEqual(Array.from(paper.sail_authors), ['Dr. Bob Visitor', 'Prof. Kok-Seng Wong']);
assert.deepEqual(Array.from(paper.corresponding_authors), ['Alice Member'], 'Saving SAIL members preserves corresponding authors');
assert.equal(forms[1].querySelectorAll('input:checked').length, 0, 'Other paper state is preserved');
forms[0].dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: sailGroup.querySelector('[data-author-action="default"]') }));
await waitFor(() => sailGroup.querySelector('[role="status"]').textContent.startsWith('Following'));
assert.equal(paper.sail_authors, null, 'The selection can return to automatic matching');
assert.deepEqual(inputs.map((input) => input.checked), [true, false, true]);
forms[0].dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: correspondingGroup.querySelector('[data-author-action="default"]') }));
await waitFor(() => correspondingGroup.querySelector('[role="status"]').textContent.startsWith('Original'));
assert.equal(paper.corresponding_authors, null, 'The original corresponding author selection can be restored');
assert.deepEqual(corresponding.map((input) => input.checked), [false, false, true]);
corresponding[0].checked = true; corresponding[2].checked = false;
forms[0].dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: correspondingGroup.querySelector('[data-author-action="save"]') }));
await waitFor(() => correspondingGroup.querySelector('[role="status"]').textContent.startsWith('Saved'));
inputs[0].checked = false; inputs[1].checked = true;
forms[0].dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await waitFor(() => sailGroup.querySelector('[role="status"]').textContent.startsWith('Saved'));
const search = window.document.querySelector('[data-sail-authors-search]');
search.value = 'second'; search.dispatchEvent(new window.Event('input', { bubbles: true }));
assert.equal(forms[0].hidden, true); assert.equal(forms[1].hidden, false);
search.value = ''; search.dispatchEvent(new window.Event('input', { bubbles: true }));
conflict = true;
forms[1].dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await waitFor(() => forms[1].querySelector('[data-author-role-group="sail"] [role="status"]').dataset.tone === 'error');
assert.match(forms[1].querySelector('[data-author-role-group="sail"] [role="status"]').textContent, /changed elsewhere/);

const pub = new JSDOM('<div data-cms-publications></div>', { url: 'https://example.org/publications/', runScripts: 'outside-only' });
pub.window.SAIL_CMS_CONTENT_CONFIG = { supabaseUrl: 'https://example.org', supabasePublishableKey: 'public', baseUrl: '' };
pub.window.SAIL_PUBLICATION_AUTHOR_ROLES = { sailMembers: [], correspondingAuthors: { 'Auto paper': ['Kok-Seng Wong'] } };
pub.window.fetch = async (url) => ({ ok: true, json: async () => String(url).includes('cms_publications') ? [paper, second, { ...paper, id: 'paper-3', title: 'Auto paper', sail_authors: null, corresponding_authors: null }] : rows.lab_members });
pub.window.eval(fs.readFileSync('public/scripts/cms-public-content.js', 'utf8'));
await waitFor(() => pub.window.document.querySelectorAll('.academic-publication-item').length === 3);
const rendered = [...pub.window.document.querySelectorAll('.academic-publication-item')];
const highlighted = (item) => [...item.querySelectorAll('.author-sail')].map((span) => span.textContent);
assert.deepEqual(highlighted(rendered[0]), ['Bob Visitor', 'Kok-Seng Wong']);
assert.deepEqual(highlighted(rendered[1]), []);
assert.deepEqual(highlighted(rendered[2]), ['Alice Member', 'Kok-Seng Wong']);
const marked = (item) => [...item.querySelectorAll('.author-corresponding-marker')].map((star) => star.previousElementSibling?.textContent);
assert.deepEqual(marked(rendered[0]), ['Alice Member']);
assert.deepEqual(marked(rendered[1]), [], 'An empty corresponding override removes all markers');
assert.deepEqual(marked(rendered[2]), ['Kok-Seng Wong'], 'Missing override preserves original markers');
if (process.env.SAIL_QA_PREVIEW) {
  admin.window.document.querySelectorAll('script').forEach((script) => script.remove());
  fs.writeFileSync('dist/author-roles-qa.html', admin.serialize());
}
console.log('Both author roles, title-free labels, search, empty overrides, conflict handling, and public rendering passed.');
