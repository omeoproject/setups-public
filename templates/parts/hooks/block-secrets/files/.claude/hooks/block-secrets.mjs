// PreToolUse hook: refuses any file tool call on a secret file. Exit 2 blocks the call and shows Claude the reason.
const isSecret = (name) =>
  /^\.env/i.test(name) || (/^\.dev\.vars/i.test(name) && !/\.example$/i.test(name)) || /^settings\.local\.json$/i.test(name);

let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const path = input?.tool_input?.file_path ?? input?.tool_input?.notebook_path ?? '';
  const name = String(path).split(/[\\/]/).pop();
  if (name && isSecret(name)) {
    process.stderr.write(`Blocked: ${name} can hold secrets. The owner edits it by hand; use the .example file for key names.\n`);
    process.exit(2);
  }
  process.exit(0);
});
