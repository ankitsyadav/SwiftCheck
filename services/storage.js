const fs = require('fs');
const path = require('path');

function filePath(name) {
  const p = path.join(__dirname, '..', 'data', name);
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return p;
}

function readJSON(name) {
  const p = filePath(name);
  if (!fs.existsSync(p)) return [];
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeJSON(name, data) {
  const p = filePath(name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

module.exports = {
  readUrls: () => readJSON('urls.json'),
  writeUrls: (d) => writeJSON('urls.json', d),
  readChecks: () => readJSON('checks.json'),
  writeChecks: (d) => writeJSON('checks.json', d)
};
