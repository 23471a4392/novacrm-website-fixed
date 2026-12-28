# Contributing to NovaCRM

Thank you for contributing to NovaCRM. All changes follow our Pull Request workflow and quality gates.

## Development Workflow

1. Create a descriptive branch from `master` (e.g., `feat/...`, `fix/...`, `test/...`, `docs/...`).
2. Keep frontend modules pure ES Modules (`"type": "module"`) without adding third-party runtime dependencies.
3. Pass all user-supplied HTML strings through `escapeHtml` (`assets/utils/security.js`), avoid inline event handlers, and prefer shared UI helpers in `assets/ui/components.js`.
4. Never commit credentials, personal access tokens, or static secret string assignments in code or tests (use `crypto.randomBytes(...)` for ephemeral test keys).
5. Place new automated unit, view, server, and end-to-end test suites under `__tests__/*.test.js` alongside regression suites in `tests/`.

## Quality Gates Before Merging

Run the verification scripts before opening a Pull Request:

```bash
npm run lint
npm run build
npm test
```

Ensure zero syntax errors, zero disallowed unsafe primitives (`eval`, `new Function`, `document.write`), a fresh `dist/build-manifest.json`, and 100% passing Jest suites.
