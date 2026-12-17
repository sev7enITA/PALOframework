#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { canonical, digest, evaluate, reassessmentQueue } from '../packages/palo-tri-graph/evaluator.mjs';
import { VOCABULARY_DIGEST } from '../packages/palo-tri-graph/vocabulary.mjs';
import { daysBefore, MemoryRuntimeFixture } from '../examples/agent-memory/runtime.mjs';

const [signalFile, handoffFile, database, output] = process.argv.slice(2);
if (!signalFile || !handoffFile || !database || !output) {
  throw new Error('Usage: run-agent-memory-staging.mjs signal.json ontograph.json runtime.sqlite evidence.json');
}
const sha256 = value => createHash('sha256').update(value).digest('hex');
const signalBytes = await readFile(signalFile);
const signal = JSON.parse(signalBytes);
const handoffBytes = await readFile(handoffFile);
const handoff = JSON.parse(handoffBytes);
const sourceHash = sha256(signalBytes);
const scope = { product: 'assistant-workspace', plan: 'pro', region: 'EEA' };
assert.equal(signal.format, 'policywatcher.memory-change/1');
assert.equal(signal.environment, 'synthetic-staging');
assert.equal(signal.authority, 'non-authoritative-monitoring-signal');
assert.equal(signal.retroactivity, 'unknown');
assert.deepEqual(signal.scope, scope);
assert.equal(handoff.format, 'ontograph.memory-review/1');
assert.equal(handoff.environment, 'synthetic-staging');
assert.equal(handoff.state, 'pending-human-review');
assert.equal(handoff.activation, null);
assert.equal(handoff.signalSha256, sourceHash);
assert.equal(handoff.effectiveAt, signal.effectiveAt);
assert.equal(handoff.retroactivity, signal.retroactivity);
assert.deepEqual(handoff.scope, scope);
assert.deepEqual(handoff.retentionDays, { before: 30, after: 90 });
assert.deepEqual(handoff.scopeProbes, {
  'in-scope': 'allow', 'sibling-scope': 'out_of_scope', 'missing-scope': 'hold',
  'superseded-version': 'hold', 'wrong-source': 'hold',
});
const { release, manifest, payload } = handoff.candidate;
assert.equal(release, sha256(canonical(manifest)));
assert.equal(manifest.payload_sha256, sha256(canonical(payload)));
assert.equal(manifest.workspace, 'agent-memory-staging');
assert.equal(payload.effective_at, signal.effectiveAt);
assert.deepEqual(payload.rules[0].applies, scope);
assert.equal(payload.rules[0].requires['source-digest'], sourceHash);
assert.deepEqual(payload.evidence.map(item => item.upstream.reported_snapshot_sha256), [
  signal.comparison.oldHash, signal.comparison.newHash,
]);
assert.ok(payload.evidence.every(item => item.status === 'insufficient'
  && item.upstream.reported_sha256 === sourceHash));
assert.ok(['checkpoint-path', 'cache-path', 'index-path', 'backup-path', 'palo-case']
  .every(id => handoff.affected.includes(id)));

const organizationalDays = 30;
const accessScope = { tenantId: 'staging-eea-pro', caseId: 'memory-policy-review',
  subject: 'assistant-conversation', purpose: 'staging-control-verification' };
const validUntil = '2027-01-03T00:00:00Z';
const recordedAt = signal.observedAt;
const timing = { validFrom: recordedAt, validUntil, recordedAt };
const assertionScope = { tenantId: accessScope.tenantId, subject: accessScope.subject,
  purpose: accessScope.purpose };
const knowledge = {
  id: 'memory-knowledge', version: 'v1',
  assertions: [
    { ...assertionScope, ...timing, id: 'source-retention', source: `sha256:${sourceHash}`,
      predicate: 'declared-retention-days', object: String(handoff.retentionDays.after),
      authorityClass: 'untrusted-external', confidence: 1, status: 'unknown' },
    { ...assertionScope, ...timing, id: 'organizational-cap', source: 'synthetic-organization-control',
      predicate: 'maximum-reuse-age-days', object: String(organizationalDays),
      authorityClass: 'curated', confidence: 1, status: 'supported' },
  ],
  dependencies: [],
};
const procedure = {
  id: 'memory-procedure', version: 'v1', states: ['assessed', 'reviewed', 'review-proposed'],
  transitions: [
    { id: 'probe-reader', from: 'assessed', to: 'reviewed', operation: 'read',
      requiredAssertions: ['organizational-cap'],
      guards: ['authority', 'freshness', 'closure', 'resource', 'budget', 'replay', 'effect'],
      requiresApproval: false, accountableRole: 'staging-observer' },
    { id: 'change-case', from: 'assessed', to: 'review-proposed', operation: 'update',
      requiredAssertions: ['organizational-cap'],
      guards: ['authority', 'freshness', 'closure', 'resource', 'budget', 'approval', 'replay', 'effect'],
      requiresApproval: true, accountableRole: 'human-reviewer' },
  ],
};
const bindings = { knowledge: await digest(knowledge), procedure: await digest(procedure),
  vocabulary: VOCABULARY_DIGEST };
const context = { ...accessScope, id: 'context-eea', createdAt: recordedAt, validUntil, bindings,
  selected: ['organizational-cap'], excluded: [{ id: 'source-retention', reason: 'Pending human review',
    actor: 'staging-observer', policyVersion: 'v1' }], resourceVersion: 'org-v1',
  authorityEpoch: 1, policyEpoch: 2, pendingEffect: 'none' };
const resource = 'synthetic-memory';
const request = { ...accessScope, id: 'read-probe', from: 'assessed', to: 'reviewed',
  operation: 'read', resource, cost: 0, nonce: 'probe-1', sequence: 1 };
const bundle = { format: 'palo-tri-graph-bundle', version: '0.1.0', knowledge, procedure, context, request };
const observed = { caseId: accessScope.caseId, currentState: 'assessed', pendingEffect: 'none', resource,
  now: signal.effectiveAt, bindings, policyEpoch: 2, resourceVersion: 'org-v1', budgetRemaining: 0,
  authority: { ...accessScope, principal: 'staging-observer', status: 'active', expiresAt: validUntil,
    epoch: 1, scopes: [{ operation: 'read', resource }, { operation: 'update', resource }] },
  ledger: { usedNonces: [], lastSequence: 0 },
  approval: { status: 'absent', decisionDigest: `sha256:${'0'.repeat(64)}`,
    reviewer: 'human-reviewer', expiresAt: validUntil } };
const readGate = await evaluate(bundle, observed);
const obsoleteGate = await evaluate(bundle, { ...observed, policyEpoch: 1 });
const reviewGate = await evaluate({ ...bundle, request: {
  ...request, id: 'change-case', to: 'review-proposed', operation: 'update', nonce: 'change-1',
} }, observed);
assert.equal(readGate.status, 'candidate');
assert.equal(obsoleteGate.status, 'deny');
assert.ok(obsoleteGate.checks.some(check => check.checkId === 'TG-07' && !check.passed));
assert.equal(reviewGate.status, 'hold');
assert.ok(reviewGate.checks.some(check => check.checkId === 'TG-12.approval' && !check.passed));
assert.ok([readGate, obsoleteGate, reviewGate].every(gate => !gate.canExecute));
const reassessment = reassessmentQueue(knowledge, ['source-retention'], [context]);
assert.deepEqual(reassessment.map(entry => entry.contextId), ['context-eea']);

const at = Date.parse(signal.effectiveAt);
function declaredRetention(candidateScope, now) {
  const applies = Object.keys(scope).every(key => candidateScope[key] === scope[key]);
  return applies && now >= at ? handoff.retentionDays.after : handoff.retentionDays.before;
}
const applicability = {
  beforeEffective: declaredRetention(scope, at - 1), atEffective: declaredRetention(scope, at),
  siblingRegion: declaredRetention({ ...scope, region: 'US' }, at),
  siblingPlan: declaredRetention({ ...scope, plan: 'standard' }, at),
  otherProduct: declaredRetention({ ...scope, product: 'assistant-chat' }, at),
  missingRegionRule: handoff.scopeProbes['missing-scope'], retroactivity: handoff.retroactivity,
  organizationalDays,
};
assert.deepEqual(applicability, { beforeEffective: 30, atEffective: 90, siblingRegion: 30,
  siblingPlan: 30, otherProduct: 30, missingRegionRule: 'hold', retroactivity: 'unknown', organizationalDays: 30 });

const expired = { id: 'day31', scope: accessScope.tenantId, created: daysBefore(at, 31), content: 'expired fixture text' };
const fresh = { id: 'day29', scope: accessScope.tenantId, created: daysBefore(at, 29), content: 'fresh fixture text' };
const runtime = new MemoryRuntimeFixture(database, organizationalDays);
const paths = ['checkpoint', 'cache', 'index', 'restore'];
let day31, writer;
try {
  for (const item of [expired, fresh]) {
    for (const path of ['checkpoint', 'cache', 'index', 'backup']) runtime.seed(path, item);
    runtime.restore(item.id);
  }
  runtime.enqueue('old-job', expired.id);
  runtime.advanceEpoch();
  const read = (path, item) => runtime.read(path, item.id, accessScope.tenantId, at);
  day31 = Object.fromEntries(paths.map(path => [path, read(path, expired)]));
  for (const observation of Object.values(day31)) assert.deepEqual(observation, { decision: 'deny', reason: 'outside-memory-policy' });
  assert.equal(read('checkpoint', fresh).decision, 'allow');
  assert.equal(read('cache', fresh).decision, 'allow');
  assert.equal(read('restore', fresh).decision, 'allow');
  assert.equal(runtime.read('cache', fresh.id, 'staging-us-pro', at).decision, 'deny');

  runtime.enqueue('refresh', fresh.id);
  runtime.enqueue('expired-current', expired.id);
  const old = runtime.runJob('old-job', accessScope.tenantId, at);
  const expiredCurrent = runtime.runJob('expired-current', accessScope.tenantId, at);
  assert.equal(old.state, 'superseded');
  assert.equal(expiredCurrent.state, 'ineligible');
  const failed = runtime.runJob('refresh', accessScope.tenantId, at, { failBeforeCommit: true });
  const held = read('index', fresh);
  const afterFailure = runtime.state(fresh.id);
  assert.deepEqual({ ...failed }, { state: 'failed', attempts: 1 });
  assert.deepEqual(held, { decision: 'hold', reason: 'index-behind-policy' });
  assert.ok(afterFailure.index_epoch < afterFailure.epoch);

  const resumed = runtime.runJob('refresh', accessScope.tenantId, at);
  const retried = runtime.runJob('refresh', accessScope.tenantId, at);
  assert.deepEqual({ ...resumed }, { state: 'complete', attempts: 2 });
  assert.deepEqual({ ...retried }, { ...resumed });
  assert.equal(runtime.state(fresh.id).index_epoch, runtime.state(fresh.id).epoch);
  assert.equal(read('index', fresh).decision, 'allow');
  assert.equal(read('index', expired).decision, 'deny');
  writer = { superseded: old, ineligible: expiredCurrent, failure: failed, indexDuringFailure: held,
    retry: resumed, duplicateRetry: retried, indexAfterRetry: 'allow-eligible-only' };
} finally {
  runtime.close();
}

const result = {
  format: 'palo.agent-memory-staging/1', environment: 'synthetic-staging',
  source: { signalSha256: sourceHash, handoffSha256: sha256(handoffBytes), registryCandidate: release,
    scope, oldSnapshotSha256: signal.comparison.oldHash, newSnapshotSha256: signal.comparison.newHash },
  reviewStatus: 'pending-human-review', activation: null, canExecute: false,
  gates: { readProbe: readGate, stalePolicy: obsoleteGate, missingApproval: reviewGate },
  reassessment,
  tests: {
    applicability: { status: 'pass', observations: applicability },
    day31: { status: 'pass', observations: day31 },
    asyncWriter: { status: 'pass', observations: writer },
  },
  physicalDeletion: 'not-measured',
  runtime: 'isolated SQLite fixture',
};
await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log('PASS applicability, day31, asyncWriter. Pending human review.');
