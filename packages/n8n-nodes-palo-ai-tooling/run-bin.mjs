import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, symlinkSync } from 'node:fs';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrateWorkflowSchemas } from './migrate-workflow-schemas.mjs';

const toolingRoot = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(toolingRoot, '../n8n-nodes-palo-ai');
const binDirectory = join(toolingRoot, 'node_modules', '.bin');
const [command, ...args] = process.argv.slice(2);

if (!command) {
	console.error('A tooling command is required.');
	process.exit(2);
}

function linkDevelopmentPackage(name, target) {
	const destination = join(projectRoot, 'node_modules', name);
	mkdirSync(dirname(destination), { recursive: true });
	try {
		symlinkSync(target, destination, process.platform === 'win32' ? 'junction' : 'dir');
	} catch (error) {
		if (error.code !== 'EEXIST') throw error;
		if (realpathSync(destination) !== realpathSync(target)) {
			throw new Error(`Refusing to replace an existing package at ${destination}. Run npm ci in the node package first.`);
		}
	}
}

const workflowPackage = join(toolingRoot, 'node_modules', 'n8n-workflow');
try {
	migrateWorkflowSchemas(workflowPackage);
	linkDevelopmentPackage('n8n-workflow', workflowPackage);
	linkDevelopmentPackage('@n8n/node-cli', join(toolingRoot, 'node-cli-shim'));
} catch (error) {
	console.error(error.message);
	process.exit(1);
}

const executable = join(binDirectory, process.platform === 'win32' ? `${command}.cmd` : command);
const result = spawnSync(executable, args, {
	cwd: projectRoot,
	env: {
		...process.env,
		PATH: `${binDirectory}${delimiter}${process.env.PATH ?? ''}`,
	},
	stdio: 'inherit',
	shell: process.platform === 'win32',
});

if (result.error) {
	console.error(`Unable to start ${command}: ${result.error.message}`);
	process.exit(1);
}

process.exit(result.status ?? 1);
