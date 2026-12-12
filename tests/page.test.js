import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const script = name => fs.readFileSync(new URL(`../extension/${name}`, import.meta.url), 'utf8');
const core = script('core/page.js');
const adapter = script('providers/chatgpt.js');
const fixture = () => JSON.parse(fs.readFileSync(new URL('./fixtures/chatgpt-branch.json', import.meta.url), 'utf8'));
const AUTH = 'https://chatgpt.com/api/auth/session';
const CONVO = 'https://chatgpt.com/backend-api/conversation/convo-123';
const reply = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });
const fakeSession = { accessToken: 'synthetic-test-token', account: { id: 'synthetic-account' } };

function harness({ url = 'https://chatgpt.com/g/g-p-project/c/convo-123', data = fixture(), responder } = {}) {
  const calls = [], downloads = [], blobs = new Map(), elements = new Map();
  let blobCount = 0;
  class Element {
    constructor(tag) { this.tag = tag; this.style = {}; this.textContent = ''; this.children = []; }
    set id(value) { this._id = value; elements.set(value, this); }
    get id() { return this._id; }
    setAttribute() {}
    addEventListener() {}
    append(...nodes) { this.children.push(...nodes); }
    appendChild(node) { this.append(node); return node; }
    remove() { if (this.id) elements.delete(this.id); }
    click() { if (this.tag === 'a') downloads.push({ filename: this.download, blob: blobs.get(this.href) }); }
  }
  class URLShim extends URL {
    static createObjectURL(blob) { const key = `blob:test/${++blobCount}`; blobs.set(key, blob); return key; }
    static revokeObjectURL() {}
  }
  const location = new URL(url);
  const ctx = vm.createContext({
    location, URL: URLShim, Blob, atob: value => Buffer.from(value, 'base64').toString('binary'),
    document: { body: new Element('body'), documentElement: new Element('html'), title: 'Fixture - ChatGPT', createElement: tag => new Element(tag), getElementById: id => elements.get(id) },
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      if (responder) return responder(String(url), options);
      if (url === AUTH) return reply(fakeSession);
      if (url === CONVO) return reply(data);
      throw new Error('Unexpected request in fixture');
    },
    setTimeout: () => {}, // No real UI cleanup timers needed in mocks.
    console: { info() {}, warn() {}, error() {} }
  });
  const inject = () => { vm.runInContext(core, ctx); vm.runInContext(adapter, ctx); };
  async function wait() {
    for (let i = 0; i < 100; i++) {
      if (!vm.runInContext("globalThis[Symbol.for('quick-markdown-exporter.busy.v1')]", ctx)) return;
      await new Promise(resolve => setTimeout(resolve, 2));
    }
    throw new Error('Exporter did not finish');
  }
  const toast = () => elements.get('quick-md-exporter-status')?.children.map(x => x.textContent).join('\n') || '';
  return { ctx, inject, wait, toast, calls, downloads };
}

async function exportPage(options) {
  const h = harness(options);
  h.inject(); await h.wait();
  return { ...h, md: h.downloads.length ? await h.downloads[0].blob.text() : '' };
}

test('exports active project branch, native Markdown, visible messages and attachment names', async () => {
  const h = await exportPage();
  assert.equal(h.downloads.length, 1);
  assert.equal(h.downloads[0].filename, 'Fixture_ Physics & Markdown.md');
  assert.match(h.md, /^# Fixture: Physics & Markdown\n/);
  assert.ok(h.md.includes('```js\nconst x = 1;\n```'));
  assert.ok(h.md.includes('| A | B |'));
  assert.ok(h.md.includes('[Link](https://example.com)'));
  assert.ok(h.md.includes('[Image: diagram.png]'));
  assert.ok(h.md.includes('Attachments: notes.txt'));
  assert.ok(h.md.includes('[Audio attachment]'));
  assert.ok(h.md.includes('[Video attachment]'));
  assert.ok(h.md.includes('[File: data.csv]'));
  assert.ok(h.md.includes('Nested text'));
  for (const excluded of ['Inactive fork', 'HIDDEN-MARKER', 'ANALYSIS-MARKER', 'TOOL-MARKER', 'CALL-MARKER', 'RECAP-MARKER', fakeSession.accessToken, fakeSession.account.id]) assert.ok(!h.md.includes(excluded), excluded);
  assert.match(h.md, /4 visible-text messages; 10 nodes on selected branch/);
  assert.equal(h.calls.length, 2);
  assert.deepEqual(h.calls.map(x => x.url), [AUTH, CONVO]);
  assert.equal(h.calls[1].options.headers.Authorization, 'Bearer synthetic-test-token');
  assert.equal(h.calls[1].options.headers['ChatGPT-Account-ID'], 'synthetic-account');
  assert.equal(h.calls[1].options.headers['chatgpt-project-id'], 'g-p-project');
  assert.equal(h.calls[0].options.credentials, 'include');
  assert.equal(h.calls[1].options.redirect, 'error');
  assert.ok(!h.calls[0].options.headers);
});

test('accepts nested response shape and falls back to latest leaf with a visible note', async () => {
  const data = fixture();
  delete data.current_node;
  const h = await exportPage({ data: { conversation: data } });
  assert.match(h.md, /latest stored branch was selected/);
  assert.ok(h.md.includes('Second answer'));
  assert.ok(!h.md.includes('Inactive fork'));
  assert.match(h.toast(), /check the export notes/);
});

test('warns about a broken branch or cycle instead of silently implying completeness', async () => {
  for (const parent of ['missing-node', 'last']) {
    const data = fixture(); data.mapping.last.parent = parent;
    const h = await exportPage({ data });
    assert.match(h.md, /missing parent or cycle/);
    assert.ok(h.md.includes('Second answer'));
  }
});

test('exports 10,000 stored messages without reading rendered conversation DOM', async () => {
  const count = 10_000;
  const mapping = {};
  for (let i = 0; i < count; i++) mapping[`m${i}`] = { parent: i ? `m${i - 1}` : null, children: i < count - 1 ? [`m${i + 1}`] : [], message: { author: { role: i % 2 ? 'assistant' : 'user' }, content: { parts: [`Synthetic message ${i} — ${'x'.repeat(120)}`] } } };
  const h = await exportPage({ data: { title: 'Long chat', current_node: `m${count - 1}`, mapping }, url: 'https://chatgpt.com/c/convo-123' });
  assert.equal(h.calls.length, 2);
  assert.ok(h.md.includes('Synthetic message 0 —'));
  assert.ok(h.md.includes('Synthetic message 9999 —'));
  assert.match(h.md, /10000 visible-text messages; 10000 nodes/);
  assert.equal((h.md.match(/^## (?:User|Assistant)$/gm) || []).length, count);
  assert.ok(!('chatgpt-project-id' in h.calls[1].options.headers));
});

test('uses the existing optional account claim fallback', async () => {
  const payload = Buffer.from(JSON.stringify({ 'https://api.openai.com/auth': { chatgpt_account_id: 'fixture-account' } })).toString('base64url');
  const h = await exportPage({ responder: url => url === AUTH ? reply({ accessToken: `x.${payload}.y` }) : reply(fixture()) });
  assert.equal(h.calls[1].options.headers['ChatGPT-Account-ID'], 'fixture-account');
  assert.ok(!h.md.includes('fixture-account'));
});

test('reports missing sign-in, API errors and invalid payloads without downloading', async () => {
  const cases = [
    [url => reply({}, 401), /session \(HTTP 401\)/, 1],
    [url => reply({}), /sign in/, 1],
    [url => url === AUTH ? reply(fakeSession) : reply({}, 429), /HTTP 429/, 2],
    [url => url === AUTH ? reply(fakeSession) : reply({}), /No conversation message mapping/, 2],
    [url => url === AUTH ? reply(fakeSession) : reply({ mapping: {} }), /No user\/assistant text/, 2],
    [url => { throw new Error(fakeSession.accessToken); }, /Cannot reach the ChatGPT session/, 1]
  ];
  for (const [responder, expected, calls] of cases) {
    const h = await exportPage({ responder });
    assert.equal(h.downloads.length, 0);
    assert.equal(h.calls.length, calls);
    assert.match(h.toast(), expected);
    assert.ok(!h.toast().includes(fakeSession.accessToken));
  }
});

test('rejects other origins before making any requests', async () => {
  const h = await exportPage({ url: 'https://example.com/c/convo-123' });
  assert.equal(h.calls.length, 0);
  assert.equal(h.downloads.length, 0);
  assert.match(h.toast(), /chatgpt.com/);
});

test('double invocation avoids concurrent exports; retry works after completion', async () => {
  const h = harness();
  h.inject(); h.inject(); await h.wait();
  assert.equal(h.calls.length, 2);
  assert.equal(h.downloads.length, 1);
  h.inject(); await h.wait();
  assert.equal(h.downloads.length, 2);
});

test('a new adapter can use shared formatter without ChatGPT code or network calls', async () => {
  const h = harness();
  vm.runInContext(core, h.ctx);
  vm.runInContext(`void globalThis[Symbol.for('quick-markdown-exporter.run.v1')](async () => ({
    title: 'CON', warnings: ['Provider reported partial results.'],
    messages: [{role:'user', markdown:'hello'}, {role:'assistant', markdown:'world', attachments:['file.txt','file.txt']}]
  }))`, h.ctx);
  await h.wait();
  assert.equal(h.downloads[0].filename, '_CON.md');
  const md = await h.downloads[0].blob.text();
  assert.match(md, /## User\n\nhello/);
  assert.match(md, /## Assistant\n\nworld\n\nAttachments: file.txt/);
  assert.match(md, /2 visible-text messages/);
  assert.match(md, /Provider reported partial results/);
  assert.equal(h.calls.length, 0);
});
