# OpenSSF Best Practices readiness

Assessment date 6 December 2026. Scope is the open-source [PALOframework repository](https://github.com/sev7enITA/PALOframework) and the artifacts it releases. The [Passing criteria](https://www.bestpractices.dev/en/criteria/0) are a prerequisite for [Silver](https://www.bestpractices.dev/en/criteria/1). A search of the badge service returned no PALOframework project record on the assessment date.

## Evidence available for Passing

| Area | Evidence to use in the questionnaire |
|---|---|
| Project, license and contribution | [README](../README.md), [MIT license](../LICENSE), [contribution requirements](../CONTRIBUTING.md) and [code of conduct](../CODE_OF_CONDUCT.md). |
| Change control and releases | [Public pull requests](https://github.com/sev7enITA/PALOframework/pulls), [versioned releases](https://github.com/sev7enITA/PALOframework/releases) and [change log](../CHANGELOG.md). |
| Reporting and disclosure | [Issue archive](https://github.com/sev7enITA/PALOframework/issues) and [security reporting policy](../SECURITY.md). Review actual acknowledgement and response records for the reporting periods required by OpenSSF. |
| Build, tests and static analysis | [Publication CI](../.github/workflows/deploy.yml), [n8n package audit and tests](../.github/workflows/n8n-node-ci.yml), [ANS integration](../.github/workflows/ans-bridge-ci.yml) and [SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=sev7enITA_PALOframework). Check release-level records before claiming a release was analyzed. |
| Vulnerability remediation | [Dependabot alerts](https://github.com/sev7enITA/PALOframework/security/dependabot) and [Sonar remediation PR](https://github.com/sev7enITA/PALOframework/pull/67). Triage relevant open alerts by supported artifact and retain the evidence for each decision. |

## Work required for Silver

| Criterion | Current evidence and remaining work |
|---|---|
| `governance`, `roles_responsibilities`, `access_continuity` | [The public project](../README.md) identifies its maintainer. Document decision and release responsibilities and establish a verified succession arrangement. Demonstrate that issue administration, change acceptance and releases can resume within one week. |
| `documentation_roadmap`, `maintenance_or_update` | The [project roadmap](../README.md#roadmap) and [release notes](../CHANGELOG.md) give a starting point. Publish a dated twelve-month horizon, scope exclusions and upgrade paths for supported artifacts. |
| `test_statement_coverage80`, `regression_tests_added50` | The CI workflows run tests. Measure statement coverage across the in-scope software and retain the report. Inventory bugs fixed over the previous six months and link the corresponding regression tests. |
| `test_policy_mandated`, `tests_documented_added` | The [contribution policy](../CONTRIBUTING.md#automated-testing) and [pull request template](../.github/PULL_REQUEST_TEMPLATE.md) require automated tests for major functionality and record how fixes are verified. Confirm adoption from reviewed pull requests. |
| `dependency_monitoring`, `updateable_reused_components` | The repository has package lockfiles and Dependabot alerts. Document regular triage and verify that supported release artifacts use remediated dependency versions. |
| `signed_releases` | The [Reader workflow](../.github/workflows/publish-knowledge-reader.yml) signs admitted container digests and attests their SBOM. Inventory the public release artifacts, sign those intended for widespread use and document verification for each channel. |
| `assurance_case` and security design | The [security policy](../SECURITY.md) and [architecture documentation](palo-ai-governance-hub-product-spec.md) establish parts of the scope. Link the threats, trust boundaries, controls and tests that support each security requirement. |

Use the official questionnaire to review every criterion before attesting. Record the evidence URL and date for each answer. Publish the badge link on the repository front page and website within the applicable OpenSSF window once the level is awarded.
