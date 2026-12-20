import {makeReview, reviewSummary, reviewIssues, testPlanCSV} from './palo-eu-agentic-core.js?v=0.2.0';

const toggle = document.querySelector('[data-palo-menu-toggle]');
toggle?.addEventListener('click', () => {
  const expanded = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(expanded));
  document.getElementById('palo-primary-nav').classList.toggle('eu-nav-open', expanded);
});

function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], {type}));
  const link = document.createElement('a'); link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const form = document.getElementById('eu-review');
const feedback = document.getElementById('eu-feedback');
function recordFromForm() {
  const values = new FormData(form);
  const system = Object.fromEntries(['name','owner','context','reviewer'].map(field => [field, String(values.get(field) || '').trim()]));
  const controls = [...document.querySelectorAll('[data-eu-control]')].map(section => {
    const id = section.dataset.euControl, state = String(values.get(`${id}-state`));
    return {id, state, evidence: String(values.get(`${id}-evidence`) || '').trim(), note: String(values.get(`${id}-note`) || '').trim(),
      reviewer: String(values.get(`${id}-reviewer`) || '').trim() || (['reviewed', 'not-applicable'].includes(state) ? system.reviewer : '')};
  });
  return makeReview(system, controls);
}
function refresh() {
  const record = recordFromForm(); const {counts} = reviewSummary(record);
  document.getElementById('eu-counts').textContent = `${counts.missing} missing | ${counts.claimed} claimed | ${counts.reviewed} reviewed | ${counts['not-applicable']} not applicable`;
  feedback.textContent = '';
}
form.addEventListener('input', refresh);
form.addEventListener('reset', () => setTimeout(refresh, 0));
form.addEventListener('submit', event => {
  event.preventDefault();
  const record = recordFromForm(), issues = reviewIssues(record);
  if (issues.length) { feedback.textContent = issues.join(' '); return; }
  download('palo-eu-agentic-review.json', JSON.stringify(record, null, 2) + '\n', 'application/json');
  const summary = reviewSummary(record);
  feedback.textContent = summary.completeDeclarations
    ? 'Review inventory exported. All controls have review declarations; evidence authenticity and compliance remain unverified.'
    : 'Draft review exported with open evidence items. This is a review inventory, not a compliance determination.';
});
document.getElementById('eu-test-plan').addEventListener('click', async () => {
  try {
    const response = await fetch('data/eu-agentic-governance.json?v=0.2.0');
    if (!response.ok) throw new Error('Test plan unavailable');
    const data = await response.json();
    download('palo-eu-agentic-test-plan.csv', testPlanCSV(data.controls), 'text/csv;charset=utf-8');
    feedback.textContent = 'Test plan exported. Every test is marked NOT RUN.';
  } catch {
    feedback.textContent = 'The test plan could not be loaded. Use the static CSV download below.';
  }
});
document.getElementById('eu-import').addEventListener('change', async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    if (file.size > 200000) throw new Error('File must be smaller than 200 KB.');
    const record = JSON.parse(await file.text()); const issues = reviewIssues(record);
    if (issues.length) throw new Error(issues.join(' '));
    for (const [key, value] of Object.entries(record.system)) form.elements.namedItem(key).value = value;
    for (const item of record.controls) for (const key of ['state','evidence','note','reviewer']) form.elements.namedItem(`${item.id}-${key}`).value = item[key];
    refresh(); feedback.textContent = 'Review loaded locally with its control reviewers preserved. Verify declarations before re-export.';
  } catch(error) { feedback.textContent = `Import rejected: ${error.message}`; }
  event.target.value = '';
});
document.getElementById('eu-enhancement').hidden = false;
refresh();
