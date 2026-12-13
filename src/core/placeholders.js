// {{key}} fills text; "{{#key}}" (quoted) becomes a bare number so JSON stays valid before filling.
function fill(text, values) {
  return String(text)
    .replace(/"\{\{#(\w+)\}\}"/g, (m, k) => (k in values && /^\d+$/.test(String(values[k])) ? String(values[k]) : m))
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in values ? String(values[k]) : m));
}

function kebab(s) {
  return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
}

function defaultValues(title, ports, today = new Date()) {
  const projectName = kebab(title);
  return {
    title: String(title).trim() || projectName,
    projectName,
    dbName: projectName,
    domain: `${projectName}.workers.dev`,
    port: ports.port,
    protoPort: ports.protoPort,
    today: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`, // local date, not UTC
  };
}

module.exports = { fill, kebab, defaultValues };
