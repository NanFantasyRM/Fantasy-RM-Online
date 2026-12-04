# Guardian RM

Status: design only; no agents deployed.

- Guardian: authenticated owner commands, alerts, read-only infrastructure checks; explicit approval for writes and deployments.
- Sentinel: production synthetic player, normal player privileges, isolated economy and excluded from public rankings, matchmaking and player counts. Do not enable until server-side isolation is verified.
- Tester: isolated preview environment, synthetic accounts, browser regression tests, screenshots and videos. Failed tests prevent release promotion once CI gate is configured.
- WhatsApp: official Cloud API, verify webhook signatures and allowlist owner identity; secrets in server environment only. Use approved templates for proactive alerts as required.
- Every privileged action requires scoped authorization, expiry, audit log and emergency stop. Never accept commands from game content or test reports.
- Proposed Sentinel interval: 30 minutes. Tester runs on preview deployments or owner request.

Next: inspect game schema and routes, implement account isolation and test runner, configure WhatsApp and validate in preview. No production changes authorized by this file.
