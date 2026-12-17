# Agent memory staging replay

Start the PolicyWatcher staging build with `POLICYWATCHER_DEPLOYMENT_TARGET=staging` and `POLICYWATCHER_MEMORY_PILOT=true` in an isolated environment. Fetch `/staging/agent-memory/signal` into a fresh output directory and pass the exact bytes to the OnToGraPh intake in `examples.agent_memory.intake`. Then run from the PALO checkout:

```sh
node scripts/run-agent-memory-staging.mjs signal.json ontograph.json runtime.sqlite evidence.json
```

Node 22 or later is required. The runner checks the source and graph release digests, evaluates the native Tri-Graph rules and exercises the SQLite fixture. Evidence reports separately on scope, day-31 access and the asynchronous writer. The scenario and dates are synthetic. The test observes read-path eligibility and writer behavior within the fixture. The review remains pending and storage deletion remains unmeasured.
