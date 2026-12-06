import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// n8n-workflow 2.50.6 still uses Zod 3's IP and record APIs. Migrate those
// calls in the private development copy until n8n adopts patched Zod 4.
export function migrateWorkflowSchemas(workflowPackage) {
	const { version } = JSON.parse(readFileSync(join(workflowPackage, 'package.json'), 'utf8'));
	if (version !== '2.50.6') {
		throw new Error(`Review the Zod migration for n8n-workflow ${version}.`);
	}

	const updates = new Map();
	for (const [format, zod] of [['cjs', 'zod_1.z'], ['esm', 'z']]) {
		const textOrNumber = `${zod}.string(), ${zod}.number()`;
		const changes = [
			['message-event-bus.js', [
				[`${zod}.string().ip({ version: 'v4' })`, `${zod}.ipv4()`],
				[`${zod}.string().ip({ version: 'v6' })`, `${zod}.ipv6()`],
				[`${zod}.record(${zod}.unknown())`, `${zod}.record(${zod}.string(), ${zod}.unknown())`],
			]],
			['schemas.js', [
				[
					`${zod}.record(${zod}.union([${textOrNumber}]))`,
					`${zod}.record(${zod}.string(), ${zod}.union([${textOrNumber}]))`,
				],
				[
					`${zod}.record(${zod}.union([${textOrNumber}, ${zod}.boolean(), ${zod}.null()]))`,
					`${zod}.record(${zod}.string(), ${zod}.union([${textOrNumber}, ${zod}.boolean(), ${zod}.null()]))`,
				],
			]],
		];

		for (const [filename, replacements] of changes) {
			const path = join(workflowPackage, 'dist', format, filename);
			const original = readFileSync(path, 'utf8');
			let updated = original;
			for (const [before, after] of replacements) {
				const matches = updated.split(before).length + updated.split(after).length - 2;
				if (matches !== 1) {
					throw new Error(`Unexpected Zod schema in n8n-workflow dist/${format}/${filename}.`);
				}
				updated = updated.replaceAll(before, after);
			}
			if (updated !== original) updates.set(path, updated);
		}
	}

	for (const [path, content] of updates) {
		const temporary = `${path}.${randomUUID()}.tmp`;
		try {
			writeFileSync(temporary, content, { flag: 'wx' });
			renameSync(temporary, path);
		} finally {
			rmSync(temporary, { force: true });
		}
	}
}
