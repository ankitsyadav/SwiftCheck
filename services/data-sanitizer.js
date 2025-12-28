const { readUrls, writeUrls, readChecks, writeChecks } = require('./storage');

function normalize(u) {
  try {
    const url = new URL(u);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch (e) {
    return null;
  }
}

function sanitizeOnStartup() {
  const urls = readUrls();
  const seen = new Map();
  const out = [];
  for (const u of urls) {
    const n = normalize(u.url || u);
    if (!n) continue;
    if (seen.has(n)) continue;
    seen.set(n, true);
    out.push({ id: u.id || Date.now().toString(), url: n, createdAt: u.createdAt || Date.now() });
  }
  writeUrls(out);
  // prune checks to match remaining urls
  const checks = readChecks();
  const validIds = new Set(out.map(o => o.id));
  const kept = checks.filter(c => validIds.has(c.id));
  writeChecks(kept);
}

module.exports = { sanitizeOnStartup };
