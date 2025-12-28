const fetch = require('node-fetch');
const { readUrls, writeUrls, readChecks, writeChecks } = require('./storage');

function normalizeUrl(u) {
  try {
    const url = new URL(u);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch (e) {
    return null;
  }
}

async function checkUrl(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', timeout: 10000 });
    const time = Date.now() - start;
    return { url, status: res.status, ok: res.ok, time, ts: Date.now() };
  } catch (err) {
    const time = Date.now() - start;
    return { url, status: null, ok: false, time, ts: Date.now(), error: err.message };
  }
}

function getAllUrls() {
  return readUrls();
}

function addUrl(rawUrl) {
  const norm = normalizeUrl(rawUrl);
  if (!norm) throw new Error('Invalid URL');
  const urls = readUrls();
  if (urls.find(u => u.url === norm)) throw new Error('URL exists');
  const entry = { id: Date.now().toString(), url: norm, createdAt: Date.now() };
  urls.push(entry);
  writeUrls(urls);
  return entry;
}

function deleteUrl(id) {
  const urls = readUrls().filter(u => u.id !== id);
  writeUrls(urls);
}

async function performCheckForAll() {
  const urls = readUrls();
  const checks = readChecks();
  for (const u of urls) {
    const res = await checkUrl(u.url);
    checks.push({ id: u.id, ...res });
  }
  // keep last 1000 checks
  const sliced = checks.slice(-1000);
  writeChecks(sliced);
  return sliced;
}

// schedule periodic checks every minute
setInterval(() => {
  performCheckForAll().catch(() => {});
}, 60 * 1000);

module.exports = { getAllUrls, addUrl, deleteUrl, performCheckForAll, checkUrl };
