export const PROFILE_VERSION = '0.2.0';
export const REVIEW_DATE = '2026-09-22';
export const CONTROL_IDS = Array.from({length: 12}, (_, i) => `DAG-${String(i + 1).padStart(2, '0')}`);
export const STATES = ['missing', 'claimed', 'reviewed', 'not-applicable'];

// This evaluates declarations in a review inventory, never compliance or evidence authenticity.
export function reviewIssues(record) {
  const issues = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) return ['Review must be an object.'];
  const allowedKeys = ['format', 'profileVersion', 'sourceReviewDate', 'createdAt', 'status', 'system', 'controls', 'limitations'];
  for (const key of Object.keys(record)) if (!allowedKeys.includes(key)) issues.push(`Unexpected field: ${key}.`);
  if (record.format !== 'palo-eu-agentic-review') issues.push('Unsupported format.');
  if (record.profileVersion !== PROFILE_VERSION) issues.push(`Unsupported profile version: expected ${PROFILE_VERSION}. Earlier inventories require a fresh review.`);
  if (record.sourceReviewDate !== REVIEW_DATE) issues.push('Source review date does not match this profile.');
  if (record.status !== 'self-declared-review-not-certification') issues.push('Required non-certification status is missing.');
  if (typeof record.createdAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(record.createdAt) || !Number.isFinite(Date.parse(record.createdAt)) || new Date(record.createdAt).toISOString() !== record.createdAt) issues.push('createdAt must be a real UTC ISO timestamp.');
  const nonempty = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 4000;
  if (!record.system || typeof record.system !== 'object' || Array.isArray(record.system)) issues.push('System details are required.');
  else {
    for (const field of ['name', 'owner', 'context', 'reviewer']) if (!nonempty(record.system[field])) issues.push(`System ${field} is required (maximum 4000 characters).`);
    for (const key of Object.keys(record.system)) if (!['name', 'owner', 'context', 'reviewer'].includes(key)) issues.push(`Unexpected system field: ${key}.`);
  }
  if (!Array.isArray(record.controls) || record.controls.length !== 12) issues.push('Exactly twelve controls are required.');
  const seen = new Set();
  for (const entry of Array.isArray(record.controls) ? record.controls : []) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) { issues.push('Invalid control entry.'); continue; }
    if (!CONTROL_IDS.includes(entry.id) || seen.has(entry.id)) issues.push(`Unknown or duplicate control: ${entry.id}.`);
    seen.add(entry.id);
    if (!STATES.includes(entry.state)) issues.push(`${entry.id}: invalid evidence state.`);
    for (const key of ['evidence', 'note', 'reviewer']) if (typeof entry[key] !== 'string' || entry[key].length > 4000) issues.push(`${entry.id}: ${key} must be text of at most 4000 characters.`);
    for (const key of Object.keys(entry)) if (!['id', 'state', 'evidence', 'note', 'reviewer'].includes(key)) issues.push(`${entry.id}: unexpected field ${key}.`);
    if (entry.state === 'reviewed' && (!nonempty(entry.evidence) || !nonempty(entry.reviewer))) issues.push(`${entry.id}: reviewed needs an evidence reference and reviewer.`);
    if (entry.state === 'not-applicable' && (!nonempty(entry.note) || !nonempty(entry.reviewer))) issues.push(`${entry.id}: not applicable needs a rationale and reviewer.`);
  }
  for (const id of CONTROL_IDS) if (!seen.has(id)) issues.push(`Missing control ${id}.`);
  if (record.limitations !== 'Inventory of reviewer declarations only. Evidence authenticity, adequacy, legal compliance and production readiness are not verified.') issues.push('Required limitations are missing.');
  return issues;
}

export function reviewSummary(record) {
  const entries = Array.isArray(record?.controls) ? record.controls : [];
  const counts = Object.fromEntries(STATES.map(state => [state, entries.filter(entry => entry?.state === state).length]));
  const issues = reviewIssues(record);
  return {counts, issues, completeDeclarations: issues.length === 0 && counts.missing === 0 && counts.claimed === 0};
}

export function makeReview(system, controls, now = new Date()) {
  return {format: 'palo-eu-agentic-review', profileVersion: PROFILE_VERSION, sourceReviewDate: REVIEW_DATE,
    createdAt: now.toISOString(), status: 'self-declared-review-not-certification', system, controls,
    limitations: 'Inventory of reviewer declarations only. Evidence authenticity, adequacy, legal compliance and production readiness are not verified.'};
}

export function csvCell(value) {
  // Defuse spreadsheet formulas in text exports as well as RFC 4180 quoting.
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function testPlanCSV(controls) {
  const rows = [['Control', 'Objective', 'Test', 'Expected result', 'Observed result', 'Evidence reference', 'Reviewer', 'Status'],
    ...controls.map(item => [item.id, item.title, item.test, item.expected, '', '', '', 'NOT RUN'])];
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
