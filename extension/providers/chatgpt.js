// Unofficial integration: read a single saved conversation using the existing
// ChatGPT session. Do not persist credentials, return them to the worker, or
// request another origin. DOM scraping is deliberately not used.
(() => {
  'use strict';
  const ORIGIN = 'https://chatgpt.com';
  const run = globalThis[Symbol.for('quick-markdown-exporter.run.v1')];

  function renderPart(part) {
    if (typeof part === 'string') return part;
    if (!part || typeof part !== 'object') return '';
    if (typeof part.text === 'string') return part.text;
    if (typeof part.transcript === 'string') return part.transcript;
    if (typeof part.caption === 'string') return part.caption;
    if (Array.isArray(part.parts)) return part.parts.map(renderPart).filter(Boolean).join('\n\n');
    const type = String(part.content_type || part.type || '');
    if (type.includes('audio')) return '[Audio attachment]';
    if (type.includes('video')) return '[Video attachment]';
    if (type.includes('file')) return `[File${part.name ? ': ' + part.name : ''}]`;
    if (type.includes('image') || String(part.asset_pointer || '').startsWith('file-service://')) {
      return `[Image${part.name ? ': ' + part.name : ''}]`;
    }
    return '';
  }

  function renderContent(content) {
    if (!content) return '';
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.map(renderPart).filter(Boolean).join('\n\n');
    if (Array.isArray(content.parts)) return content.parts.map(renderPart).filter(Boolean).join('\n\n');
    if (typeof content.text === 'string') return content.text;
    return '';
  }

  function normalize(data) {
    const mapping = data?.mapping || data?.conversation?.mapping;
    if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping)) {
      throw new Error('No conversation message mapping in the API response.');
    }
    const exists = id => typeof id === 'string' && Object.hasOwn(mapping, id) && mapping[id] && typeof mapping[id] === 'object';
    const warnings = [];
    let cursor = data.current_node || data.conversation?.current_node;
    if (!exists(cursor)) {
      const entries = Object.entries(mapping).filter(([id]) => exists(id));
      const leaves = entries.filter(([, node]) => !node.children?.length);
      const candidates = leaves.length ? leaves : entries;
      candidates.sort(([, a], [, b]) => (a.message?.create_time || 0) - (b.message?.create_time || 0));
      cursor = candidates.at(-1)?.[0];
      warnings.push('The active conversation node was unavailable; the latest stored branch was selected.');
    }
    const path = [];
    const visited = new Set();
    while (cursor != null) {
      if (!exists(cursor) || visited.has(cursor)) {
        warnings.push('The conversation tree contains a missing parent or cycle; this export may be incomplete.');
        break;
      }
      visited.add(cursor);
      path.push(mapping[cursor]);
      cursor = mapping[cursor].parent;
    }
    path.reverse();
    const messages = [];
    for (const node of path) {
      const m = node.message;
      if (!m || !['user', 'assistant'].includes(m.author?.role)) continue;
      if (m.metadata?.is_visually_hidden_from_conversation) continue;
      if (m.recipient && m.recipient !== 'all') continue;
      if (m.channel === 'analysis' || m.metadata?.channel === 'analysis') continue;
      if (['thoughts', 'reasoning_recap'].includes(m.content?.content_type)) continue;
      messages.push({
        role: m.author.role,
        markdown: renderContent(m.content),
        attachments: (Array.isArray(m.metadata?.attachments) ? m.metadata.attachments : [])
          .map(a => a?.name || a?.filename).filter(Boolean)
      });
    }
    const title = String(data.title || data.conversation?.title || document.title || 'ChatGPT Conversation')
      .replace(/\s*[|–—-]\s*ChatGPT.*$/i, '').trim() || 'ChatGPT Conversation';
    return { title, messages, nodeCount: path.length, warnings };
  }

  async function extract({ update }) {
    if (location.origin !== ORIGIN) throw new Error('Open a saved conversation on chatgpt.com.');
    const match = location.pathname.match(/(?:^|\/)c\/([^/]+)/);
    if (!match) throw new Error('Open an individual saved ChatGPT conversation.');
    let conversationId;
    try { conversationId = decodeURIComponent(match[1]); }
    catch { throw new Error('Invalid conversation URL.'); }
    const projectId = location.pathname.split('/').find(x => x.startsWith('g-p-'));
    const endpoint = `/backend-api/conversation/${encodeURIComponent(conversationId)}`;
    const options = { credentials: 'include', cache: 'no-store', redirect: 'error' };

    // Absolute same-origin URLs prevent accidental dependence on document.baseURI.
    let sessionResponse;
    try { sessionResponse = await fetch(`${ORIGIN}/api/auth/session`, options); }
    catch { throw new Error('Cannot reach the ChatGPT session endpoint.'); }
    if (!sessionResponse.ok) throw new Error(`Cannot read ChatGPT session (HTTP ${sessionResponse.status}).`);
    let session;
    try { session = await sessionResponse.json(); }
    catch { throw new Error('ChatGPT returned an invalid session response.'); }
    const token = session?.accessToken;
    if (typeof token !== 'string' || !token) throw new Error('ChatGPT did not return a session access token; sign in.');

    let accountId = session.account?.id || session.accountId || session.user?.account_id || session.user?.accountId;
    if (!accountId) {
      try {
        const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const claims = JSON.parse(atob(b64));
        accountId = claims['https://api.openai.com/auth']?.chatgpt_account_id || claims.chatgpt_account_id;
      } catch { /* Account header optional for some sessions. */ }
    }
    const headers = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-OpenAI-Target-Path': endpoint,
      'X-OpenAI-Target-Route': '/backend-api/conversation/{conversation_id}'
    };
    if (accountId) headers['ChatGPT-Account-ID'] = accountId;
    if (projectId) headers['chatgpt-project-id'] = projectId;
    update('Loading saved conversation messages…');
    let response;
    try { response = await fetch(`${ORIGIN}${endpoint}`, { ...options, headers }); }
    catch { throw new Error('Cannot reach the ChatGPT conversation endpoint.'); }
    if (!response.ok) throw new Error(`Conversation request failed (HTTP ${response.status}). The undocumented ChatGPT API may have changed.`);
    let data;
    try { data = await response.json(); }
    catch { throw new Error('ChatGPT returned an invalid conversation response.'); }
    return normalize(data);
  }

  // Intentionally do not return the conversation or auth information as an
  // executeScript result. The runner downloads the Markdown in the page.
  void run(extract);
})();
