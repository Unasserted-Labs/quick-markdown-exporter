// Service worker only. Each adapter is injected on demand into the matching tab.
// Add a registry entry and a corresponding bundled page script to add a provider.
export const providers = Object.freeze([
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    matches: url => url.hostname === 'chatgpt.com' &&
      /(?:^|\/)c\/[^/]+/.test(url.pathname),
    script: 'providers/chatgpt.js',
    world: 'MAIN' // Preserve the existing ChatGPT page-session integration.
  }
]);

export function selectProvider(urlString) {
  try {
    const url = new URL(urlString);
    if (url.protocol !== 'https:') return null;
    return providers.find(provider => provider.matches(url)) ?? null;
  } catch {
    return null;
  }
}
