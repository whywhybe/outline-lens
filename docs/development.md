# Development

Use Node.js 24. Building the plugin and running the package tests require no npm dependencies.

```sh
npm test
npm run build
```

The build writes the unpacked plugin, installable ZIP and SHA-256 file to `dist/`. For a source archive, run `python scripts/source.py` with Python 3.10+.

For integration tests, place the Loader checkout in `../codex-script-loader` and install Playwright and Microsoft Edge. If Playwright is outside the Node module path, set `PLAYWRIGHT_MODULE` to its module directory. Run `npm run browser` for interaction tests and `npm run stress` for performance checks. Run `npm run documents` for a virtualized file fixture, tab switching and resource budgets. These tests use isolated pages without a Codex account. See [the test report](acceptance.md) in the source tree for test scope and limitations.
