import { queryPolicyImpact } from '../../../assets/palo-impact-graph.js';

const model = window.PALO_STACK_MODEL;
const status = document.getElementById('impact-status');
const results = document.getElementById('impact-results');
const stage = document.getElementById('impact-snapshot');
const scope = document.getElementById('impact-case');
const run = document.getElementById('impact-run');
const snapshots = new Map();
let loading;
let requestSequence = 0;
const el = (tag, content, className) => {
  const node = document.createElement(tag);
  if (content != null) node.textContent = String(content);
  if (className) node.className = className;
  return node;
};
function table(headings, rows, caption) {
  const wrap = el('div', null, 'stack-table-scroll');
  const table = el('table', null, 'stack-table');
  table.append(el('caption', caption));
  const head = el('thead'), header = el('tr');
  for (const title of headings) { const cell = el('th', title); cell.scope = 'col'; header.append(cell); }
  head.append(header); table.append(head);
  const body = el('tbody');
  for (const row of rows) { const tr = el('tr'); for (const value of row) tr.append(el('td', value)); body.append(tr); }
  table.append(body); wrap.append(table); return wrap;
}
function renderModel() {
  document.getElementById('stack-layer-table').append(table(['Layer / plane', 'Function'], model.view.nodes.map(node => [node.label, node.role]), 'Technical layers, governance and external monitoring'));
  const target = document.getElementById('stack-er-table');
  target.append(el('p', `${model.entityTypes.length} entity types and ${model.relationshipTypes.length} typed relationships. Cardinalities apply within the recorded scope and valid interval.`));
  target.append(table(['Entity', 'Definition'], model.entityTypes.map(item => [item.id, item.origin === 'palo-3.1' ? 'Existing PALO 3.1 entity' : 'Additive draft entity']), 'Entity vocabulary'));
  target.append(table(['Source', 'Relationship', 'Target', 'Targets per source'], model.relationshipTypes.map(rule => [rule.sourceTypes.join(', '), rule.id, rule.targetTypes.join(', '), `${rule.minPerSource || 0}..${rule.maxPerSource || 'many'}`]), 'Relationship contract'));
}
async function loadSnapshots() {
  if (!loading) loading = Promise.all(['dependency-graph.json', 'reviewed-dependency-graph.json'].map(async (file, i) => {
    const response = await fetch(new URL(`../../../examples/policy-impact/${file}`, import.meta.url));
    if (!response.ok) throw new Error('The example graph could not be loaded.');
    snapshots.set(i ? 'reviewed' : 'detected', await response.json());
  })).catch(error => { loading = null; snapshots.clear(); throw error; });
  return loading;
}
async function trace() {
  const request = ++requestSequence;
  run.disabled = true;
  results.replaceChildren();
  status.textContent = 'Reading the selected example snapshot...';
  try {
    await loadSnapshots();
    if (request !== requestSequence) return;
    const graph = snapshots.get(stage.value);
    const report = queryPolicyImpact(graph, model, { signalId: 'signal-demo-retention', asOf: graph.snapshotAt, knownAt: graph.snapshotAt, tenantId: graph.tenantId, caseId: scope.value || undefined });
    const labels = new Map(graph.nodes.map(node => [node.id, node.label]));
    const count = report.affectedSystems.length;
    status.textContent = `${count} system${count === 1 ? '' : 's'} linked to the changed service. ${report.affectedSystems.some(item => item.priorDecisions.some(decision => decision.properties.outcome === 'hold')) ? 'The support case includes an illustrative hold decision; prior decisions remain visible.' : 'Applicability requires owner review.'}`;
    results.append(el('p', `Example snapshot: ${graph.snapshotAt}. The independent analytics system has no mapped dependency on the changed service.`, 'stack-snapshot'));
    for (const result of report.affectedSystems) {
      const card = el('article', null, 'stack-impact-card');
      card.append(el('h3', result.system.label));
      card.append(el('p', `${result.controls.length} control implementation | ${result.gates.length} gate | ${result.evidenceToReview.length} evidence records to review`, 'stack-impact-summary'));
      const path = el('details'); path.append(el('summary', 'Inspect the dependency path'));
      path.append(table(['From', 'Relationship', 'To'], result.dependencyPath.map(edge => [labels.get(edge.source), edge.relation, labels.get(edge.target)]), 'Accepted dependency mappings'));
      card.append(path);
      card.append(table(['Review item', 'Recorded state'], [
        ['Case', result.cases.map(item => item.label).join(', ') || 'No case mapped'],
        ['Control', result.controls.map(item => item.label).join(', ') || 'No control mapped'],
        ['Gate', result.gates.map(item => item.label).join(', ') || 'No gate mapped'],
        ['Applicability', result.applicabilityAssessments.map(item => `${item.label}: ${item.properties.status}`).join('; ') || 'Review must be created'],
        ...result.priorDecisions.map(item => [`Decision ${item.properties.sequence} (illustrative)`, `${item.properties.outcome}: ${item.properties.rationale}`])
      ], 'Scoped review and decision history'));
      const evidence = el('details'); evidence.append(el('summary', 'Evidence to revisit'));
      const list = el('ul'); for (const item of result.evidenceToReview) list.append(el('li', `${item.type}: ${item.label}`)); evidence.append(list); card.append(evidence);
      results.append(card);
    }
    results.append(el('p', report.warnings.join(' '), 'stack-boundary'));
    document.documentElement.dataset.impactStatus = report.status;
  } catch (error) {
    status.textContent = `Impact is unavailable: ${error.message}`;
    document.documentElement.dataset.impactStatus = 'unavailable';
  } finally { if (request === requestSequence) run.disabled = false; }
}
run.addEventListener('click', trace);
stage.addEventListener('change', trace);
scope.addEventListener('change', trace);
renderModel();
window.addEventListener('palo:graph-mode', event => { if (event.detail.mode === 'stack' && !snapshots.size) trace(); });
if (document.documentElement.dataset.graphMode === 'stack') trace();
