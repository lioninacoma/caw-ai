# Security policy

## Supported versions

Security fixes go into the latest release of caw-ai. Please update before you report.

## Reporting a vulnerability

Please don't open a public issue. Use GitHub's private vulnerability reporting on this repository
(**Security** → **Report a vulnerability**) and include what you did, what you expected and what happened.

Examples of what counts: a way around the browser's host lock, a page under test acting as you in the workbench, a test
account's secret reaching the agent or a file, the agent leaving its box, the release workflow publishing something it should
not.

## What caw protects and where it stops

[Security and data](docs/security.md) describes the agent's box, the host lock, masking and their limits, for example that a
deliberately misbehaving agent can transform a value in the page past the mask. A report about a documented limit is welcome
too, if you see a way to close it.
