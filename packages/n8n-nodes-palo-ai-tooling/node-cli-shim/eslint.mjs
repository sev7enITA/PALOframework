import { createRequire } from 'node:module';
import { defineConfig } from 'eslint/config';
import { config as cliConfig } from '../node_modules/@n8n/node-cli/dist/configs/eslint.js';

const cliRequire = createRequire(new URL('../node_modules/@n8n/node-cli/dist/configs/eslint.js', import.meta.url));
const { n8nCommunityNodesPlugin } = cliRequire('@n8n/eslint-plugin-community-nodes');
const packageConfig = cliConfig.find((item) => item.files?.includes('package.json'));

export const config = defineConfig(cliConfig.filter((item) => item !== packageConfig), {
	...packageConfig,
	files: ['package.json', '**/*.node.json'],
	extends: [n8nCommunityNodesPlugin.configs.recommended],
});
