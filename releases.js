import { siteConfig } from './config.js?v=20261215-v0902';
import { trackEvent } from './analytics.js';
import { translate } from './i18n.js?v=20261215-v0902';

const moduleRoot = new URL('./', import.meta.url);
const t = phrase => translate(phrase, globalThis.document?.documentElement?.lang);
const messages = Object.freeze({
  loading: 'Consultando as versões públicas disponíveis para Android…',
  unavailable: 'O APK será disponibilizado aqui quando houver uma versão pública válida no GitHub Releases.',
  rate_limited: 'A consulta pública ao GitHub está temporariamente limitada. Tente novamente mais tarde ou confira os Releases.',
  not_found: 'Não foi possível encontrar Releases públicos nesta consulta. Confira o GitHub Releases; o download aparecerá quando houver um APK público.',
  timeout: 'A consulta ao GitHub demorou mais que o esperado. Tente novamente ou confira os Releases.',
  error: 'Não foi possível confirmar o APK agora. Verifique sua conexão, tente novamente ou confira os Releases.',
});

function configuration(config = {}) { return { ...siteConfig, ...config }; }

function repositoryUrl(value, config, kind) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.origin !== 'https://github.com' || url.username || url.password) return null;
    const parts = url.pathname.split('/').slice(1);
    const permittedRepos = [config.repo, config.legacyRepo].filter(Boolean);
    if (parts[0]?.toLowerCase() !== config.owner.toLowerCase() || !permittedRepos.some(repo => parts[1]?.toLowerCase() === repo.toLowerCase()) || parts[2] !== 'releases') return null;
    if (kind === 'apk') {
      if (parts[3] !== 'download' || !parts[4] || parts.length < 6 || !/\.apk$/i.test(decodeURIComponent(parts.at(-1)))) return null;
    } else if (parts[3] !== 'tag' || !parts[4]) return null;
    return url.href;
  } catch { return null; }
}

function localNotesUrl(tag, config) {
  const path = matchesPreview(tag, config) ? config.notesPath : config.historicalLocalNotes?.[tag];
  if (typeof path !== 'string') return null;
  try {
    const url = new URL(path, moduleRoot);
    if (['v0.9.0.2', 'v0.9.0'].includes(tag) && globalThis.document?.documentElement?.lang === 'en') {
      url.pathname = url.pathname.replace(/index\.html$/, 'en.html');
    }
    // Configured notes stay inside the package; do not permit remote redirects.
    return url.href.startsWith(moduleRoot.href) ? url.href : null;
  } catch { return null; }
}

function matchesPreview(tag, config) {
  const version = tag.replace(/^v/i, '').split(/[-+]/, 1)[0];
  return version === config.previewVersion;
}

/** Returns the latest published public release with a usable uploaded APK, or null. */
export function selectPublicApkRelease(list, options = {}) {
  if (!Array.isArray(list)) return null;
  const config = configuration(options);
  const candidates = [];
  const excluded = new Set(Array.isArray(config.excludedReleaseTags)
    ? config.excludedReleaseTags.map(tag => String(tag).trim().toLowerCase()) : []);
  for (const item of list) {
    if (!item || item.draft !== false || item.private === true || item.repository?.private === true || (item.visibility && item.visibility !== 'public')) continue;
    if (typeof item.tag_name !== 'string' || !item.tag_name.trim() || typeof item.published_at !== 'string') continue;
    if (excluded.has(item.tag_name.trim().toLowerCase())) continue;
    const published = Date.parse(item.published_at);
    if (!Number.isFinite(published) || !Array.isArray(item.assets)) continue;
    const tagName = item.tag_name.trim();
    const expectedApk = config.releaseApkByTag?.[tagName];
    const apk = item.assets.find(asset => asset && typeof asset.name === 'string' && /\.apk$/i.test(asset.name)
      && (!expectedApk || asset.name === expectedApk)
      && asset.state === 'uploaded' && Number.isFinite(asset.size) && asset.size > 0
      && repositoryUrl(asset.browser_download_url, config, 'apk'));
    if (!apk) continue;
    const releaseUrl = repositoryUrl(item.html_url, config, 'notes');
    candidates.push({
      tagName,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : tagName,
      publishedAt: item.published_at,
      prerelease: item.prerelease === true,
      assetName: apk.name,
      assetSizeBytes: apk.size,
      downloadUrl: repositoryUrl(apk.browser_download_url, config, 'apk'),
      releaseUrl,
      notesUrl: localNotesUrl(tagName, config) || releaseUrl,
      published,
    });
  }
  candidates.sort((a, b) => b.published - a.published);
  if (!candidates.length) return null;
  const { published, ...selected } = candidates[0];
  return selected;
}

function nextPageUrl(linkHeader, apiUrl, visited) {
  const next = linkHeader?.split(',').find(part => /;\s*rel="next"/.test(part));
  if (!next) return null;
  const value = /<([^>]+)>/.exec(next)?.[1];
  const url = new URL(value);
  const endpoint = new URL(apiUrl);
  if (url.origin !== endpoint.origin || url.pathname !== endpoint.pathname || url.username || url.password
    || url.searchParams.get('per_page') !== '100' || !/^[1-9]\d*$/.test(url.searchParams.get('page') || '') || visited.has(url.href)) {
    throw new Error('Invalid public releases pagination');
  }
  return url.href;
}

/** Fetches public metadata only; no token, cookies, local save, or backend is used. */
export async function fetchPublicApkRelease({ fetchImpl = globalThis.fetch, config: options = {}, timeoutMs } = {}) {
  const config = configuration(options);
  if (typeof fetchImpl !== 'function') return { status: 'error' };
  const configRepos = [config.repo, config.legacyRepo].filter((repo, i, repos) => repo && repos.indexOf(repo) === i);
  const controller = new AbortController();
  let timeoutReached = false;
  let timer;
  const deadline = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      timeoutReached = true;
      controller.abort();
      reject(new Error('Public releases timeout'));
    }, timeoutMs ?? config.requestTimeoutMs);
  });
  const request = async () => {
    let failure = 'unavailable';
    // The dedicated release repository is canonical. Older APKs are a fallback
    // only when no verified, public Android APK is available there.
    for (const repo of configRepos) {
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(repo)}/releases?per_page=100`;
      const releases = [];
      const visited = new Set();
      let url = apiUrl;
      let repoFailure = null;
      while (url) {
        visited.add(url);
        const response = await fetchImpl(url, { method: 'GET', credentials: 'omit',
          headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal });
        if (response.status === 403 || response.status === 429) { repoFailure = 'rate_limited'; break; }
        if (response.status === 404) { repoFailure = 'not_found'; break; }
        if (!response.ok) { repoFailure = 'error'; break; }
        const list = await response.json();
        if (!Array.isArray(list)) { repoFailure = 'error'; break; }
        releases.push(...list);
        url = nextPageUrl(response.headers?.get('link'), apiUrl, visited);
      }
      if (repoFailure) {
        if (failure === 'unavailable') failure = repoFailure;
        continue;
      }
      const release = selectPublicApkRelease(releases, config);
      if (release) return { status: 'available', release };
    }
    return { status: failure };
  };
  try { return await Promise.race([request(), deadline]); }
  catch { return { status: timeoutReached ? 'timeout' : 'error' }; }
  finally { clearTimeout(timer); }
}

function nodes(root, name) { return root.querySelectorAll(`[data-release-${name}]`); }
function text(root, name, value) {
  for (const node of nodes(root, name)) node.textContent = value;
}
function link(root, name, url, label) {
  for (const node of nodes(root, name)) {
    node.hidden = !url;
    node.removeAttribute('href');
    if (url) {
      node.setAttribute('href', url);
      node.setAttribute('rel', 'noopener noreferrer');
      node.textContent = label;
    }
  }
}

/** Keeps stale or unconfirmed links out of the document, including failed retries. */
export function renderReleaseState(root, state, options = {}) {
  const config = configuration(options);
  const release = state.release;
  const download = state.status === 'available' && release ? repositoryUrl(release.downloadUrl, config, 'apk') : null;
  const status = state.status === 'available' && !download ? 'unavailable' : state.status;
  let notes = null;
  if (download) {
    notes = localNotesUrl(release.tagName || '', config) || repositoryUrl(release.notesUrl, config, 'notes');
  }
  text(root, 'status', t(download ? `APK público disponível para Android${release.prerelease ? ' · versão Beta' : ''}.` : messages[status] || messages.error));
  text(root, 'version', download ? release.tagName : t('Disponibilidade futura'));
  text(root, 'name', download ? release.name : t('Acompanhe as versões públicas do Astraryx Idle'));
  text(root, 'size', download && Number.isFinite(release.assetSizeBytes) ? t('Tamanho aproximado: ') + (release.assetSizeBytes / (1024 * 1024)).toFixed(0) + t(' MB · arquivo hospedado no GitHub') : '');
  link(root, 'download', download, t('Baixar APK') + ` · ${release?.tagName || ''}`);
  for (const node of nodes(root, 'download')) {
    if (download) {
      node.setAttribute('data-release-tag', release.tagName);
      node.setAttribute('data-release-size-mb', String(Math.round(release.assetSizeBytes / (1024 * 1024))));
    } else {
      node.removeAttribute('data-release-tag');
      node.removeAttribute('data-release-size-mb');
    }
  }
  link(root, 'notes', notes, t('Notas desta versão'));
  for (const node of nodes(root, 'status')) {
    node.setAttribute('aria-live', 'polite');
    node.setAttribute('role', 'status');
  }
  for (const node of nodes(root, 'action')) {
    node.hidden = false;
    node.disabled = status === 'loading';
    node.textContent = t(status === 'loading' ? 'Consultando…' : 'Verificar novamente');
  }
}

/** Mount once per page. `.ready` resolves after the initial query; `.retry()` refreshes it. */
export function mountReleases(root = document, options = {}) {
  if (!nodes(root, 'status').length) return { ready: Promise.resolve(), retry: async () => {} };
  let pending;
  let lastState = { status: 'loading' };
  root.addEventListener?.('astraforge:languagechange', () => renderReleaseState(root, lastState, options.config));
  const retry = () => {
    if (pending) return pending;
    lastState = { status: 'loading' };
    renderReleaseState(root, lastState, options.config);
    pending = fetchPublicApkRelease(options).then(state => {
      lastState = state;
      renderReleaseState(root, state, options.config);
      return state;
    }).finally(() => { pending = null; });
    return pending;
  };
  for (const node of nodes(root, 'download')) {
    node.addEventListener('click', () => {
      if (node.hidden || !node.getAttribute('href')) return;
      trackEvent('apk_download_click', {
        release_version: node.getAttribute('data-release-tag') || 'unknown',
        file_size_mb: Number(node.getAttribute('data-release-size-mb')) || 0,
      });
    });
  }
  for (const node of nodes(root, 'notes')) {
    node.addEventListener('click', () => {
      if (!node.hidden && node.getAttribute('href')) trackEvent('release_notes_click');
    });
  }
  for (const node of nodes(root, 'action')) node.addEventListener('click', retry);
  return { ready: retry(), retry };
}
