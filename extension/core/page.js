// Shared page-side runner. This classic script and the selected adapter are
// injected together. No conversation data or credentials are sent to the worker.
(() => {
  'use strict';
  const RUN = Symbol.for('quick-markdown-exporter.run.v1');
  const BUSY = Symbol.for('quick-markdown-exporter.busy.v1');

  function makeToast() {
    document.getElementById('quick-md-exporter-status')?.remove();
    const root = document.createElement('div');
    root.id = 'quick-md-exporter-status';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    root.style.cssText = 'all:initial;box-sizing:border-box;position:fixed;bottom:24px;right:24px;z-index:2147483647;max-width:min(420px,calc(100vw - 48px));min-width:260px;padding:16px 18px;border-radius:12px;background:#17212f;color:#fff;box-shadow:0 10px 35px #0006;font:14px/1.5 system-ui,sans-serif;white-space:normal;';
    const heading = document.createElement('div');
    heading.textContent = 'Markdown export';
    heading.style.cssText = 'font:600 15px/1.4 system-ui,sans-serif;margin-bottom:5px;';
    const details = document.createElement('div');
    details.textContent = 'Reading conversation…';
    details.style.cssText = 'font:13px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Dismiss';
    button.style.cssText = 'display:none;margin-top:10px;border:1px solid #8da1b8;border-radius:6px;background:transparent;color:#fff;padding:4px 10px;font:12px system-ui,sans-serif;cursor:pointer;';
    button.addEventListener('click', () => root.remove());
    root.append(heading, details, button);
    (document.body || document.documentElement).appendChild(root);
    return {
      update(value) { details.textContent = value; },
      finish(value, warning = false) {
        heading.textContent = 'Markdown download requested';
        details.textContent = value;
        button.style.display = 'inline-block';
        if (!warning) setTimeout(() => root.remove(), 10000);
      },
      fail(value) {
        heading.textContent = 'Markdown export failed';
        details.textContent = value;
        button.style.display = 'inline-block';
      }
    };
  }

  function cleanTitle(value) {
    return String(value || 'AI Conversation').replace(/[\r\n\x00-\x1F]+/g, ' ').trim() || 'AI Conversation';
  }

  function filenameFor(title) {
    let safe = title.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').slice(0, 120).replace(/[. ]+$/g, '');
    if (!safe) safe = 'AI Conversation';
    // Windows device names are reserved even with a file extension.
    if (/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(safe)) safe = '_' + safe;
    return `${safe}.md`;
  }

  function format(conversation) {
    const title = cleanTitle(conversation.title);
    const warnings = Array.isArray(conversation.warnings) ? conversation.warnings.filter(Boolean) : [];
    if (!Array.isArray(conversation.messages)) throw new Error('The provider returned an invalid conversation.');
    const messages = [];
    for (const message of conversation.messages) {
      if (!['user', 'assistant'].includes(message?.role)) continue;
      let body = typeof message.markdown === 'string' ? message.markdown.trim() : '';
      const files = Array.isArray(message.attachments) ? message.attachments.filter(name => typeof name === 'string' && name) : [];
      const newFiles = [...new Set(files)].filter(name => !body.includes(name));
      if (newFiles.length) body += `${body ? '\n\n' : ''}Attachments: ${newFiles.join(', ')}`;
      if (body) messages.push(`## ${message.role === 'user' ? 'User' : 'Assistant'}\n\n${body}`);
    }
    if (!messages.length) throw new Error('No user/assistant text in the saved conversation.');
    const count = messages.length;
    const branchInfo = Number.isInteger(conversation.nodeCount) ? `; ${conversation.nodeCount} nodes on selected branch` : '';
    const markdown = [
      `# ${title}`,
      ...warnings.flatMap(warning => ['', `> Note: ${String(warning).replace(/[\r\n]+/g, ' ')}`]),
      '', messages.join('\n\n---\n\n'),
      '', `<!-- ${count} visible-text messages${branchInfo}. -->`, ''
    ].join('\n');
    return { markdown, filename: filenameFor(title), count, warnings };
  }

  function download(markdown, filename) {
    const blobURL = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    try {
      anchor.href = blobURL;
      anchor.download = filename;
      (document.body || document.documentElement).appendChild(anchor);
      anchor.click();
    } finally {
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(blobURL), 10000);
    }
  }

  // Adapter contract: async extract({ update }) => normalized conversation.
  // Shared code does not know about authentication or site-specific response shapes.
  globalThis[RUN] = async function runProvider(extract) {
    if (globalThis[BUSY]) return;
    globalThis[BUSY] = true;
    let toast;
    try {
      toast = makeToast();
      const conversation = await extract({ update: value => toast.update(value) });
      const { markdown, filename, count, warnings } = format(conversation);
      download(markdown, filename);
      toast.finish(`${count} messages; ${filename}${warnings.length ? ' — check the export notes.' : ''}`, warnings.length > 0);
    } catch (error) {
      // No response bodies, authorization headers or raw exceptions are logged.
      if (toast) toast.fail(error instanceof Error ? error.message : 'Unexpected export error.');
    } finally {
      delete globalThis[BUSY];
    }
  };
})();
