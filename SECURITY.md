# Security policy

## Reporting a vulnerability

Do **not** open a public issue for a vulnerability. Use GitHub's private vulnerability reporting
("Security" → "Advisories" → "Report a vulnerability") on the repository, or contact the maintainers
through the security contact listed in the repository profile.

Include:

- the affected version and platform;
- steps to reproduce, ideally with a disposable device;
- the impact, especially any path that could select an internal disk or write without confirmation;
- any suggested fix or mitigation.

We will acknowledge the report as soon as practical, investigate, and coordinate disclosure. Please
give us reasonable time to release a fix before publishing details.

## Scope

In scope:

- bypassing system/internal-disk filtering;
- writing without a typed confirmation or fresh revalidation;
- path traversal or symlink tricks in device or image handling;
- shell or command injection;
- unintended elevation or privilege escalation;
- release or update artifacts that can be substituted without detection.

Out of scope:

- damage caused by deliberately selecting the wrong disposable drive after confirming it;
- warnings from unsigned builds (documented behavior);
- vulnerabilities in third-party operating-system tools or bootloaders.

The detailed security model is in [`docs/security.md`](docs/security.md).
