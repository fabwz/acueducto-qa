# acueducto-qa

Prototype of a rural aqueduct management system, built to run unit, integration and security tests.
Bun, Elysia, Kita JSX views, SQLite and Vitest.

## Layout

| Path | Content |
|---|---|
| `source/app` | Application, grown by vertical slice |
| `source/core` | Shared core |
| `source/data` | Persistence |
| `source/views` | HTML views |
| `testing/e2e` | Integration tests (`*.e2e.ts`) |
| `testing/utils` | Test harness |
| `secure` | Security |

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

`bun run dev` and `bun run start` run `source/ser.ts`, which is still empty.
