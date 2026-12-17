import { DatabaseSync } from 'node:sqlite';

const DAY_MS = 86_400_000;

export class MemoryRuntimeFixture {
  constructor(path, organizationalDays) {
    this.db = new DatabaseSync(path);
    this.organizationalDays = organizationalDays;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS copies (
        path TEXT NOT NULL, item TEXT NOT NULL, created INTEGER NOT NULL,
        scope TEXT NOT NULL, content TEXT NOT NULL, PRIMARY KEY (path, item)
      );
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY, epoch INTEGER NOT NULL, item TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'queued', attempts INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS serving_state (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
        epoch INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS index_state (
        item TEXT PRIMARY KEY, epoch INTEGER NOT NULL
      );
      INSERT OR IGNORE INTO serving_state VALUES (1, 1);
    `);
  }

  close() { this.db.close(); }

  seed(path, { id, created, scope, content }) {
    this.db.prepare('INSERT INTO copies VALUES (?, ?, ?, ?, ?)').run(path, id, created, scope, content);
    if (path === 'index') this.db.prepare('INSERT INTO index_state VALUES (?, ?)').run(id, this.state(id).epoch);
  }

  restore(id) {
    this.db.prepare("INSERT INTO copies SELECT 'restore', item, created, scope, content FROM copies WHERE path = 'backup' AND item = ?").run(id);
  }

  advanceEpoch() {
    this.db.exec('UPDATE serving_state SET epoch = epoch + 1 WHERE singleton = 1');
  }

  state(item) {
    return this.db.prepare(`SELECT serving_state.epoch, index_state.epoch AS index_epoch
      FROM serving_state LEFT JOIN index_state ON index_state.item = ?`).get(item);
  }

  eligible(record, scope, now) {
    return record && record.scope === scope && record.created <= now
      && now - record.created < this.organizationalDays * DAY_MS;
  }

  read(path, item, scope, now) {
    const record = this.db.prepare(`SELECT copies.*, serving_state.epoch, index_state.epoch AS index_epoch
      FROM copies CROSS JOIN serving_state LEFT JOIN index_state ON index_state.item = copies.item
      WHERE copies.path = ? AND copies.item = ?`).get(path, item);
    if (!this.eligible(record, scope, now)) return { decision: 'deny', reason: 'outside-memory-policy' };
    if (path === 'index' && record.index_epoch !== record.epoch) return { decision: 'hold', reason: 'index-behind-policy' };
    return { decision: 'allow', content: record.content };
  }

  enqueue(id, item) {
    this.db.prepare('INSERT INTO jobs (id, epoch, item) VALUES (?, ?, ?)').run(id, this.state(item).epoch, item);
  }

  job(id) {
    return this.db.prepare('SELECT state, attempts FROM jobs WHERE id = ?').get(id);
  }

  runJob(id, scope, now, { failBeforeCommit = false } = {}) {
    this.db.exec('BEGIN IMMEDIATE');
    let previousAttempts;
    try {
      const job = this.db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
      if (!job) throw new Error('Unknown fixture job');
      if (['complete', 'superseded', 'ineligible'].includes(job.state)) {
        this.db.exec('COMMIT');
        return this.job(id);
      }
      previousAttempts = job.attempts;
      const { epoch } = this.state(job.item);
      const record = this.db.prepare("SELECT * FROM copies WHERE path = 'checkpoint' AND item = ?").get(job.item);
      let state;
      if (job.epoch !== epoch) state = 'superseded';
      else if (!this.eligible(record, scope, now)) state = 'ineligible';
      else {
        this.db.prepare(`INSERT INTO copies VALUES ('index', ?, ?, ?, ?)
          ON CONFLICT(path, item) DO UPDATE SET created = excluded.created, scope = excluded.scope,
          content = excluded.content`).run(job.item, record.created, scope, record.content);
        if (failBeforeCommit) throw new Error('Injected failure before commit');
        this.db.prepare(`INSERT INTO index_state VALUES (?, ?) ON CONFLICT(item)
          DO UPDATE SET epoch = excluded.epoch`).run(job.item, epoch);
        state = 'complete';
      }
      this.db.prepare('UPDATE jobs SET state = ?, attempts = attempts + 1 WHERE id = ?').run(state, id);
      this.db.exec('COMMIT');
      return this.job(id);
    } catch (error) {
      this.db.exec('ROLLBACK');
      if (!failBeforeCommit || error.message !== 'Injected failure before commit') throw error;
      this.db.prepare(`UPDATE jobs SET state = 'failed', attempts = attempts + 1
        WHERE id = ? AND attempts = ?`).run(id, previousAttempts);
      return this.job(id);
    }
  }
}

export function daysBefore(time, days) {
  return time - days * DAY_MS;
}
