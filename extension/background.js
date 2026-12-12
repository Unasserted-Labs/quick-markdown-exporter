import { selectProvider } from './providers/registry.js';

async function showBadge(tabId, label, color, title) {
  await Promise.all([
    chrome.action.setBadgeText({ tabId, text: label }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setTitle({ tabId, title })
  ]);
}

// Invoked only by the toolbar or shortcut. No persistent host access.
export async function exportTab(tab) {
  if (tab?.id == null) return;
  const provider = selectProvider(tab.url || '');
  if (!provider) {
    await showBadge(tab.id, 'N/A', '#6b7280',
      'Open a saved conversation on a supported AI website, then click again.');
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['core/page.js', provider.script],
      world: provider.world ?? 'ISOLATED'
    });
    await showBadge(tab.id, '', '#2563eb',
      'Export requested. Check the status message on this page.');
  } catch {
    await showBadge(tab.id, 'ERR', '#b91c1c',
      'Could not start export. Reload the conversation and try again.');
  }
}

function invoke(tab) {
  void exportTab(tab).catch(() => console.error('Quick Markdown Exporter: could not update tab.'));
}
chrome.action.onClicked.addListener(invoke);
chrome.commands.onCommand.addListener(command => {
  if (command !== 'export-markdown') return;
  void chrome.tabs.query({ active: true, currentWindow: true })
    .then(([tab]) => invoke(tab))
    .catch(() => console.error('Quick Markdown Exporter: shortcut failed.'));
});
