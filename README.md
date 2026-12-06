# acueducto-qa

Prototype of a rural aqueduct management system, built to run unit, integration and security tests.
Bun, Elysia, Kita JSX views, SQLite and Vitest.

## Layout

| Path | Content |
|---|---|
| `source/app` | Vertical slices: `<slice>/<slice>.<role>.ts` |
| `source/core` | Clock, access policy, hashing, errors, headers |
| `source/data` | SQLite schema and repositories |
| `source/views` | HTML views (Kita JSX) |
| `testing/e2e` | Integration tests (`*.e2e.ts`) |
| `testing/utils` | Test harness |
| `secure` | Security tests, local HTTPS proxy and external checks |

Unit tests live next to the code they cover (`*.spec.ts`).

Path aliases: `@env`, `@boot`, `@app/*`, `@core/*`, `@data/*`, `@views/*`, `@e2e/*`, `@utils/*`, `@secure/*`.

## Commands

```bash
bun install
cp .env.sample .env
bun run test          # all tests
bun run test:unit
bun run test:e2e
bun run test:secure
bun run coverage
bun run typecheck
bun run scan:xss
```

`bun run dev` and `bun run start` serve the app. On an empty database, `ADMIN_USERNAME` and `ADMIN_PASSWORD` create the first administrator.

The `tdd-red` tag holds the rule signatures and failing tests of the red phase.
