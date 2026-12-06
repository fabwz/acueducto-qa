# acueducto-qa

Prototipo del sistema de gestión del acueducto rural de San Vito, construido para ejecutar pruebas unitarias, integrales y de seguridad, y para practicar TDD.
Bun, Elysia, vistas JSX con Kita, SQLite y Vitest, en TypeScript estricto.

## Alcance

**Construido:** usuarios y acceso, roles y permisos, abonados y medidores, lecturas (individuales y por lote), facturación, pagos, auditoría, estado de cuenta y dos páginas HTML (`/login` y `/portal`).

**Solo documentado:** incidencias, suspensiones del servicio, mantenimientos, inventario, reportes, aplicación móvil, VPN, respaldos y redundancia.

## Inicio rápido

Requiere [Bun](https://bun.sh) (comprobado con la versión 1.3.14).

```bash
bun install
cp .env.sample .env   # definir ADMIN_PASSWORD antes de la primera ejecución
bun run dev           # modo watch; `bun run start` sin él
```

La aplicación escucha en `http://127.0.0.1:3000`; abrir `/login`.

| Variable | Valor por defecto | Uso |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` o `production` |
| `HOST` | `127.0.0.1` | Dirección del servidor |
| `PORT` | `3000` | Puerto del servidor |
| `DATABASE_PATH` | `./storage/acueducto.sqlite` | Archivo SQLite; se crea si no existe |
| `ADMIN_USERNAME` | vacío | Primer administrador |
| `ADMIN_PASSWORD` | vacío | Contraseña del primer administrador |

El administrador se crea solo cuando la base no tiene usuarios. La contraseña necesita de 12 a 64 caracteres, no puede contener el nombre de usuario ni ser una contraseña común.

La cookie de sesión es `Secure`. Para servir la aplicación con HTTPS local, ejecutar [Caddy](https://caddyserver.com) junto a ella y abrir `https://localhost`:

```bash
caddy run --config secure/https-proxy/Caddyfile
```

## Pruebas

| Comando | Ejecuta |
|---|---|
| `bun run test` | Todas las pruebas |
| `bun run test:unit` | Unitarias (`source/**/*.spec.ts`) |
| `bun run test:e2e` | Integrales (`testing/**/*.e2e.ts`) |
| `bun run test:secure` | Seguridad (`secure/`) |
| `bun run coverage` | Cobertura de `source/` (Istanbul) |
| `bun run typecheck` | Revisión de tipos de TypeScript |
| `bun run scan:xss` | Revisión estática de XSS en las vistas |

Usar estos scripts: ejecutan Vitest con `--bun`, necesario para `bun:sqlite`. Cada prueba recibe una base en memoria nueva y un reloj controlado.

| Tipo | ID | Planificadas | En verde |
|---|---|---|---|
| Unitarias | PU-01 a PU-24 | 24 | 0 (sin escribir) |
| Integrales | PI-01 a PI-06 | 6 | 6 |
| Seguridad | PS-01 a PS-10 | 10 | 10 |

Las verificaciones externas con sqlmap, OWASP ZAP, curl y Wireshark están pendientes; los pasos están en [`secure/external-checks.md`](secure/external-checks.md). Ejecutarlas solo contra la aplicación local y con datos ficticios.

### Cómo escribir las unitarias

El tag `tdd-red` tiene las firmas de las reglas lanzando `not implemented`. Escribir las pruebas sobre ese tag para capturar la fase roja y después integrarlas en `main`:

```bash
git switch -c unit-tests tdd-red
bun run test:unit
```

- El nombre de cada prueba inicia con su ID, por ejemplo `PU-01 ...`.
- Seguir el patrón Arrange, Act, Assert.
- Mantener el resultado esperado del plan; no cambiarlo para que una prueba pase.
- Los casos, datos y funciones a probar están en [`specifies.md`](.claude/delta/specifies.md).

## Estructura

| Ruta | Contenido |
|---|---|
| `source/boot.ts` | Arma la aplicación y el contenedor de dependencias |
| `source/ser.ts` | Levanta el servidor y crea el primer administrador |
| `source/app` | Slices verticales: `<slice>/<slice>.<rol>.ts` (`rules`, `ports`, `service`, `schema`, `routes`) |
| `source/core` | Reloj, política de acceso, hash, errores y cabeceras |
| `source/data` | Esquema SQLite y repositorios |
| `source/views` | Vistas HTML (JSX con Kita) |
| `testing/e2e` | Pruebas integrales (`*.e2e.ts`) |
| `testing/utils` | Utilidades de prueba y datos semilla |
| `secure` | Pruebas de seguridad, proxy HTTPS local y verificaciones externas |

Las pruebas unitarias viven junto al código que cubren (`*.spec.ts`).

Alias de rutas: `@env`, `@boot`, `@app/*`, `@core/*`, `@data/*`, `@views/*`, `@e2e/*`, `@utils/*`, `@secure/*`.

## API

| Método y ruta | Acceso |
|---|---|
| `GET /login` | Público |
| `POST /auth/login` | Público |
| `POST /auth/logout` | Cualquier sesión |
| `POST /users`, `GET /users` | Administrador |
| `PATCH /users/:id`, `PATCH /users/:id/role` | Administrador |
| `POST /clients` | Administrador |
| `GET /clients?search=` | Administrador, cajero |
| `PATCH /clients/:id` | Administrador |
| `POST /readings`, `POST /readings/batch` | Lector |
| `POST /payments` | Cajero |
| `GET /invoices/:id` | Administrador, cajero, abonado dueño |
| `GET /clients/:id/statement` | Administrador, cajero, abonado dueño |
| `GET /audit?entity=&recordId=` | Administrador |
| `GET /portal` | Abonado |

Los roles en el código son `administrator`, `cashier`, `reader`, `technician`, `board` y `client`. `technician` y `board` tienen permisos definidos, pero ninguna ruta en este prototipo.

## Reglas de negocio

| Área | Regla |
|---|---|
| Facturación | Cargo base de ₡2 500, más ₡150 por m³ de 1 a 10, ₡250 de 11 a 30 y ₡400 desde 31 |
| Facturación | Una factura por medidor y mes, con vencimiento a los 15 días de emitida |
| Facturación | Un saldo vencido recibe un recargo del 2 %, una sola vez |
| Pagos | Monto mayor que cero y hasta el saldo; se permiten pagos parciales |
| Pagos | Una transferencia requiere una referencia que no se haya usado |
| Cuentas | Bloqueo de 15 minutos tras 5 intentos fallidos consecutivos |
| Sesiones | Expiran tras 15 minutos de inactividad u 8 horas en total |
| Auditoría | Los registros no se pueden modificar ni borrar |

## Notas de seguridad

- El JSX de Kita **no** escapa el texto por defecto. Agregar `safe` al elemento más interno que muestre datos de usuario y ejecutar `bun run scan:xss`.
- Las consultas son parametrizadas y la entrada se valida en el servidor.
- Las contraseñas se guardan como hash Argon2id; de las sesiones solo se guarda el hash del token.
- Nunca incluir `.env` en un commit; solo se versiona `.env.sample`.

## Documentos del proyecto

| Documento | Contenido |
|---|---|
| [`approach.md`](.claude/delta/approach.md) | Alcance, stack, requerimientos, reglas de negocio y orden de trabajo |
| [`specifies.md`](.claude/delta/specifies.md) | Plan de pruebas, avance y trazabilidad |
| [`schemas.md`](.claude/delta/schemas.md) | Modelo de datos, tarifa, permisos y datos semilla |
