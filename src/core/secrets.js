// Secret filter: used by the harvester, the part editor and the writer. Never weakened.
const path = require('path');

const SECRET_NAME = [
  /^\.env(\..*)?$/i,            // .env, .env.local, .env.production
  /^\.dev\.vars$/i,             // .dev.vars (the .example file is fine)
  /^settings\.local\.json$/i,
  /^id_(rsa|ed25519|ecdsa)$/i,
  /\.(pem|key|p12|pfx)$/i,
  /^credentials(\.json)?$/i,
];

const SECRET_TEXT = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /(^|\s|:)_auth(Token)?\s*=\s*\S+/m,        // npm registry auth in .npmrc
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,          // GitHub tokens
  /\bgithub_pat_[A-Za-z0-9_]{30,}/,
  /\bsk-(ant-)?[A-Za-z0-9_-]{24,}/,        // Anthropic / OpenAI style keys
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,        // Slack
  /\bAKIA[0-9A-Z]{16}\b/,                  // AWS access key id
  /\b(api[_-]?key|api[_-]?token|secret|password|auth[_-]?token)\b["']?\s*[:=]\s*["']?[A-Za-z0-9_\-+/]{20,}/i,
];

function isSecretPath(rel) {
  const base = path.basename(String(rel).replace(/\\/g, '/'));
  if (/\.example$/i.test(base)) return false;
  return SECRET_NAME.some((re) => re.test(base));
}

function looksLikeSecret(text) {
  return typeof text === 'string' && SECRET_TEXT.some((re) => re.test(text));
}

/** Throws if a file must not be stored or written. */
function assertSafe(rel, content) {
  if (isSecretPath(rel)) throw new Error(`Refused secret file: ${rel}`);
  if (looksLikeSecret(typeof content === 'string' ? content : '')) throw new Error(`Refused: ${rel} looks like it contains a secret`);
}

module.exports = { isSecretPath, looksLikeSecret, assertSafe };
