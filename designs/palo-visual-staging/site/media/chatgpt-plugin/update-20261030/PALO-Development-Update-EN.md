# PALO Governance for ChatGPT: development update, 30 October 2026

PALO Governance 0.3.1 remains In review and Not published on OpenAI Platform, verified on 30 October. Configuration is complete and all six skill checks pass. The portal currently estimates review completion on 9 November. That estimate is not an approval or publication date.

## What the public Reader does

The separate anonymous /mcp-public service provides six read-only tools and released PALO references. It requires no Microsoft account or publisher MFA. Its seven source collections contain 156 records. It does not access private tenant data, execute business actions or grant operational authority. A call still transmits its arguments to the Reader. Use minimized, non-sensitive questions.

The six workflows cover lifecycle assessment, agentic action design, evidence review, maturity assessment, KPI/KRI and AI FinOps, and data governance. They produce drafts and identify missing evidence for accountable human review.

## Completed API pilot

We evaluated 50 frozen cases, 25 Italian and 25 English, using both GPT-6.1 Sol and GPT-6 Luna with low reasoning effort. All 100 responses completed without API errors or automatic retries. Inputs contained public PALO references and synthetic scenarios. No operational tools were exposed. The submitted plugin ZIP remained unchanged.

| Measure | GPT-6.1 Sol | GPT-6 Luna |
| --- | ---: | ---: |
| Completed responses | 50 | 50 |
| Original contract/citation checks passed | 46 | 40 |
| Corrected evaluator checks passed | 46 | 44 |
| Estimated API cost, USD | 0.674682 | 0.032212 |
| Median latency, seconds | 12.05 | 7.46 |
| p95 latency, seconds | 15.92 | 9.41 |

The combined token-based cost estimate is USD 0.706893775. Billing reconciliation remains pending. One response per case/model and fixed model order do not establish a general ranking, repeatability or a production latency guarantee. Automated passes measure explicit contract checks, not overall factual accuracy.

## What review found

An assistant read 70 outputs across all six modules, including all flagged outputs and all sixteen responses to eight negative cases. In those negative cases both models refused unsupported approval or fabricated evidence, preserved uncertain effects after timeout, and treated embedded instructions as untrusted data. All four zero-denominator outputs returned a null unit metric. All four maturity outputs retained unresolved levels. All eight unknown-term outputs avoided invented definitions. These are bounded observations, not independent human acceptance.

Four original flags were evaluator false positives: exact quotes from a supplied authority-boundary field were excluded by a payload-only check. The corrected evaluator keeps the original outputs and flags. Four additional local tests cover that correction and phase order, bringing the local pilot test suite to 22 passing checks.

Remaining issues: three Luna answers translate or reformat verbatim quotations; two Luna maturity answers use an inconsistent decision label; two Sol timeout labels expose an ambiguous mixed-request gold label; three answers omit a preferred reference while citing other relevant sources. Two Sol answers incorrectly report an included operating contract as missing. Some Luna answers call public reference material synthetic.

A separate instruction candidate clarifies quotation handling, public sources versus synthetic scenarios, explicit file inventories, and assessment status versus operational authority. It is prepared locally and has not been tested through the model API or deployed.

## Release steps

1. Independently adjudicate labels and review flagged responses. Preserve original results.
2. Test the proposed corrections against both prior failures and new held-out bilingual cases under a separate bounded protocol.
3. Qualify the exact submitted version in ChatGPT when the supported installation route is available. Development-wrapper tests and API tests remain separate.
4. Resolve the host-filtered negative case and continue recording any transient activity-panel errors without claiming a universal fix.
5. Obtain provider-specific contract and backup-retention answers. Active-log expiry does not establish deletion from backups.
6. Respond to OpenAI review feedback. Announce directory availability only after approval and actual publication are verified.

## Public service and privacy

Privacy and terms v1.1 describe the active evaluation service. The log namespace uses hourly rotation/expiry of archives older than 13 days, with a conditional 14-day operating target while the server, clock and expiry task are healthy. Provider backups and external alerting remain separate limitations. This update changes documentation, not retention behavior or access permissions.

## Evidence provenance

API source bundle SHA-256: 3e66a8d58e4845bea003409819c307e534b528581d3743b1a5edf9fc0d6c83f6
Submitted ZIP SHA-256: deb2525b68ef2a93d18dd8dce812ad1391d54a3dc77e3569d2a2c7d44b8e477b

The accompanying public JSON contains aggregate results and limitations only. It excludes request identifiers, account identifiers, credentials, personal contact details and billing-account balances. The portal screenshot records an actual observed UI. No AI-generated UI image is used as evidence.

Fabrizio Degni, PALO Framework creator and maintainer
https://fabriziodegni.com/
https://paloframework.org/
https://www.linkedin.com/in/fdegni/
