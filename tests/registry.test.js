import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { providers, selectProvider } from '../extension/providers/registry.js';

test('only supported HTTPS saved conversation URLs match', () => {
  for (const url of ['https://chatgpt.com/c/abc', 'https://chatgpt.com/g/g-p-project/c/abc', 'https://chatgpt.com/g/g-custom/c/abc?x=y']) assert.equal(selectProvider(url)?.id, 'chatgpt');
  for (const url of ['', 'bad-url', 'http://chatgpt.com/c/abc', 'https://chatgpt.com/', 'https://chatgpt.com/share/abc', 'https://chatgpt.com.evil.example/c/abc', 'https://example.com/c/abc', 'chrome://extensions']) assert.equal(selectProvider(url), null);
});

test('registered adapters exist and manifest retains narrow permissions', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['activeTab', 'scripting']);
  assert.ok(!manifest.host_permissions && !manifest.content_scripts && !manifest.optional_host_permissions);
  assert.equal(manifest.background.type, 'module');
  assert.equal(new Set(providers.map(p => p.id)).size, providers.length);
  for (const p of providers) {
    assert.ok(fs.existsSync(new URL(`../extension/${p.script}`, import.meta.url)));
    assert.ok(['MAIN', 'ISOLATED', undefined].includes(p.world));
  }
  for (const file of Object.values(manifest.icons)) assert.ok(fs.existsSync(new URL(`../extension/${file}`, import.meta.url)));
});

test('toolbar and shortcut route through the same on-demand injection; failures show badge', async () => {
  const listeners = {}, calls = [];
  let fail = false;
  globalThis.chrome = {
    action: { onClicked: { addListener(fn) { listeners.click = fn; } }, setBadgeText: async opts => calls.push(['badge', opts]), setBadgeBackgroundColor: async () => {}, setTitle: async () => {} },
    commands: { onCommand: { addListener(fn) { listeners.command = fn; } } },
    tabs: { query: async () => [{ id: 3, url: 'https://chatgpt.com/c/abc' }] },
    scripting: { executeScript: async opts => { if (fail) throw new Error('denied'); calls.push(['script', opts]); } }
  };
  try {
    const { exportTab } = await import('../extension/background.js');
    const settle = () => new Promise(resolve => setImmediate(resolve));
    listeners.click({ id: 1, url: 'https://chatgpt.com/c/abc' }); await settle();
    listeners.click({ id: 2, url: 'https://example.com' }); await settle();
    listeners.command('export-markdown'); await settle();
    listeners.command('other-command'); await settle();
    assert.deepEqual(calls.filter(([k]) => k === 'script').map(([, v]) => v), [
      { target: { tabId: 1 }, files: ['core/page.js', 'providers/chatgpt.js'], world: 'MAIN' },
      { target: { tabId: 3 }, files: ['core/page.js', 'providers/chatgpt.js'], world: 'MAIN' }
    ]);
    assert.ok(calls.some(([k, v]) => k === 'badge' && v.tabId === 2 && v.text === 'N/A'));
    fail = true;
    await exportTab({ id: 4, url: 'https://chatgpt.com/c/abc' });
    assert.ok(calls.some(([k, v]) => k === 'badge' && v.tabId === 4 && v.text === 'ERR'));
  } finally { delete globalThis.chrome; }
});
