// Public website configuration only. Never add tokens or private project paths here.
export const siteConfig = Object.freeze({
  owner: 'AstraryxIdle',
  repo: 'astraryx-releases',
  // Historical APKs remain available in the original site repository.
  legacyRepo: 'astraryxidle.github.io',
  locale: 'pt-BR',
  siteUrl: 'https://astraryxidle.github.io/',
  // Public GA4 measurement ID. Events are sent only after visitors opt in.
  ga4MeasurementId: 'G-SZHF2LMYG0',
  // These test APKs remain available via the app update feed but not the site download widget.
  excludedReleaseTags: ['v0.8.6.1'],
  // Prefer the APK that the signed update feed serves for this tag.
  releaseApkByTag: Object.freeze({ 'v0.9.0.3': 'Astraryx-Idle-v0.9.0.3-universal.apk', 'v0.9.0.2': 'Astraryx-Idle-v0.9.0.2-universal.apk', 'v0.9.0': 'Astraryx-Idle-v0.9.0-universal.apk', 'v0.8.7.0': 'Astraryx-Idle-v0.8.7.0-r2.apk', 'v0.8.7.1': 'Astraryx-Idle-v0.8.7.1.apk', 'v0.8.7.2': 'Astraryx-Idle-v0.8.7.2.apk', 'v0.8.7.3': 'Astraryx-Idle-v0.8.7.3.apk', 'v0.8.7.4': 'Astraryx-Idle-v0.8.7.4.apk', 'v0.8.7.5': 'Astraryx-Idle-v0.8.7.5.apk', 'v0.8.7.6': 'Astraryx-Idle-v0.8.7.6-universal.apk', 'v0.8.7.7': 'Astraryx-Idle-v0.8.7.7-universal.apk', 'v0.8.8.0': 'Astraryx-Idle-v0.8.8.0-universal.apk', 'v0.8.8.4': 'Astraryx-Idle-v0.8.8.4-universal.apk', 'v0.8.8.5': 'Astraryx-Idle-v0.8.8.5-universal.apk', 'v0.8.9.0': 'Astraryx-Idle-v0.8.9.0-universal.apk' }),
  previewVersion: '0.9.0.2',
  previewStatus: 'published',
  // Resolved against this module directory, so deep pages work in GitHub Pages.
  // The local notes path is used when the published APK matches previewVersion.
  notesPath: 'updates/brasas-e-estrelas/index.html',
  historicalLocalNotes: Object.freeze({ 'v0.9.0': 'updates/v0.9.0/index.html', 'v0.8.9.0': 'updates/v0.8.9.0/index.html', 'v0.8.8.5': 'updates/v0.8.8.5/index.html' }),
  requestTimeoutMs: 8000,
});
