# approach.md: qué vamos a construir

Proyecto: sistema de gestión del acueducto rural de San Vito (prototipo para pruebas).
Documentos relacionados: [specifies.md](specifies.md) y [schemas.md](schemas.md).

## 1. Objetivo

Construir lo mínimo del sistema que permita ejecutar de verdad las pruebas unitarias, integrales y de seguridad, aplicar TDD y sacar resultados para las partes 3 a 6 del documento.

## 2. Alcance

**Se construye:** usuarios y acceso, roles y permisos, abonados y medidores, lecturas, facturación, pagos, auditoría, estado de cuenta y dos páginas HTML (`/login` y `/portal`).

**No se construye** (solo se documenta): incidencias, suspensiones, mantenimientos, inventario, reportes, aplicación móvil, VPN, respaldos y redundancia.

## 3. Stack

| Pieza | Elección | Motivo |
|---|---|---|
| Lenguaje | TypeScript en modo estricto | Un solo lenguaje para API, vistas y pruebas |
| Runtime | Bun | Incluye SQLite y hash Argon2id (`Bun.password`) |
| Framework | Elysia | Permite probar con `app.handle()` sin abrir puertos |
| Vistas | `@elysiajs/html` (JSX con Kita) | HTML desde el mismo backend |
| Base de datos | SQLite (`bun:sqlite`) | Sin servidor; base en memoria para pruebas |
| Pruebas | Vitest con cobertura `istanbul` | Se ejecuta sobre Bun |
| Seguridad | OWASP ZAP, sqlmap, curl, Wireshark | Evidencia externa a las pruebas automatizadas |
| HTTPS local | Caddy como proxy inverso | Para PS-09 |

## 4. Estructura

Tres capas en la raíz: `source/` (código), `testing/` (pruebas) y `secure/` (seguridad).

```
source/
  app/       crece por slice vertical: billing/ subscribers/ readings/ payments/ users/ auth/ audit/
  core/      lo compartido entre slices: permisos, sesiones, guardas, cabeceras
  data/      schema.sql, conexión y repositorios
  views/     layout.tsx  login.tsx  portal.tsx
  boot.ts    arma la aplicación (la usan las pruebas)
  env.ts     variables de entorno
  ser.ts     levanta el puerto
testing/
  e2e/       pruebas integrales (*.e2e.ts)
  utils/     harness: base de prueba, datos semilla, reloj controlado, login
secure/      pruebas de seguridad (*.e2e.ts o *.spec.ts)
```

Las pruebas unitarias viven junto al código que cubren (`*.spec.ts`).

| Alias | Carpeta |
|---|---|
| `@env` | `source/env.ts` |
| `@boot` | `source/boot.ts` |
| `@app/*` | `source/app/*` |
| `@core/*` | `source/core/*` |
| `@data/*` | `source/data/*` |
| `@views/*` | `source/views/*` |
| `@e2e/*` | `testing/e2e/*` |
| `@utils/*` | `testing/utils/*` |
| `@secure/*` | `secure/*` |

Reglas de diseño:
- La lógica de negocio de cada slice es TypeScript puro: sin Elysia ni SQLite.
- La fecha actual y los repositorios se inyectan, para controlar el reloj en PU-20 y PS-06.
- `boot.ts` recibe la base de datos como parámetro, así cada prueba usa una limpia.
- Identificadores y mensajes de error en el código van en inglés (`.claude/rules/code-english-only.md`).

## 5. Configuración

```bash
bun install
cp .env.sample .env
bun run test        # todas
bun run test:unit
bun run test:e2e
bun run test:secure
bun run coverage    # istanbul sobre source/
bun run typecheck
bun run scan:xss
```

La configuración vive en `package.json`, `tsconfig.json` (JSX de Kita y alias) y `vitest.config.ts` (proyectos `unit`, `e2e` y `secure`). Los scripts de prueba usan `--bun`, obligatorio para `bun:sqlite`.

## 6. Cuidado con JSX y XSS

Kita **no escapa el contenido por defecto**. Los atributos sí, el texto entre etiquetas no.

```tsx
<p>{abonado.direccion}</p>       // vulnerable
<p safe>{abonado.direccion}</p>  // escapado
```

Todo dato que venga de un usuario lleva `safe` en el elemento más interno. Revisión estática: `bun run scan:xss`.

## 7. API

| Método y ruta | Roles | Casos |
|---|---|---|
| GET /login | Público | PS-03 |
| POST /auth/login | Público | PS-01, PS-04, PI-03 |
| POST /auth/logout | Con sesión | PS-06 |
| POST /usuarios | Administrador | PI-03, PS-05 |
| GET /usuarios | Administrador | PS-08 |
| PATCH /usuarios/:id/rol | Administrador | PS-05 |
| POST /abonados | Administrador | PS-03 |
| GET /abonados?buscar= | Administrador, cajero | PS-02 |
| PATCH /abonados/:id | Administrador | PI-06 |
| POST /lecturas | Lector | PI-01 |
| POST /lecturas/lote | Lector | PI-05 |
| POST /pagos | Cajero | PI-02, PS-10 |
| GET /facturas/:id | Administrador, cajero, abonado dueño | PI-01, PS-07 |
| GET /abonados/:id/estado-cuenta | Administrador, cajero, abonado dueño | PI-02, PI-04 |
| GET /auditoria | Administrador | PI-02, PI-06 |
| GET /portal | Abonado | PI-04, PS-03 |

Códigos: 200/201 correcto, 400 datos inválidos, 401 sin sesión o credenciales malas, 403 sin permiso, 404 no existe, 409 duplicado.

Para no revelar si un usuario existe (PS-04), credenciales malas, usuario inexistente y cuenta bloqueada responden igual: 401 con el mismo mensaje.

## 8. Requerimientos funcionales

| ID | Módulo | Requerimiento | ¿Se programa? |
|---|---|---|---|
| RF-01 | Abonados | Registrar, consultar, editar e inactivar abonados con su información personal y dirección. | Sí |
| RF-02 | Abonados | Registrar la ubicación geográfica del servicio y el medidor asociado a cada abonado. | Sí |
| RF-03 | Abonados | Consultar el estado de cuenta y el consumo histórico de cada abonado. | Sí |
| RF-04 | Lecturas | Registrar las lecturas periódicas de los medidores desde dispositivos móviles conectados a Internet. | Sí |
| RF-05 | Lecturas | Sincronizar las lecturas capturadas en campo con la base de datos central. | Simulado con lote |
| RF-06 | Facturación | Generar automáticamente las facturas de cada período de cobro a partir de las lecturas sincronizadas. | Sí |
| RF-07 | Pagos | Registrar pagos presenciales en caja. | Sí |
| RF-08 | Pagos | Registrar pagos por transferencia bancaria con su número de referencia. | Sí |
| RF-09 | Pagos | Actualizar el saldo y el estado de las facturas al registrar un pago. | Sí |
| RF-10 | Portal | Permitir al abonado consultar sus recibos, historial de consumo y estado de cuenta en un portal web. | Sí |
| RF-11 | Incidencias | Registrar y dar seguimiento a fugas, daños en tuberías y otras averías. | No |
| RF-12 | Incidencias | Registrar y gestionar suspensiones del servicio. | No |
| RF-13 | Mantenimiento | Programar y registrar mantenimientos preventivos de la infraestructura. | No |
| RF-14 | Inventario | Administrar el inventario de materiales y registrar los utilizados en cada reparación. | No |
| RF-15 | Reportes | Generar reportes estadísticos de pérdidas de agua por sector. | No |
| RF-16 | Reportes | Generar reportes de morosidad por sector. | No |
| RF-17 | Reportes | Generar reportes operativos y financieros para la administración y la junta directiva. | Solo permiso de lectura |
| RF-18 | Usuarios | Crear, modificar, desactivar y desbloquear cuentas de usuario. | Sí |
| RF-19 | Usuarios | Autenticar a los usuarios y permitir el cierre de sesión. | Sí |
| RF-20 | Usuarios | Asignar roles y permisos a cada usuario según sus funciones. | Sí |
| RF-21 | Auditoría | Registrar y consultar los cambios realizados sobre la información crítica. | Sí |

## 9. Requerimientos no funcionales

| ID | Atributo | Requerimiento |
|---|---|---|
| RNF-01 | Seguridad | Toda comunicación entre clientes, sucursales y servidor debe viajar cifrada con HTTPS (TLS 1.2 o superior); el acceso administrativo remoto requiere además VPN. |
| RNF-02 | Seguridad | Las contraseñas deben almacenarse únicamente como hash con Argon2id. |
| RNF-03 | Seguridad | El acceso a funciones y datos debe regirse por el principio de mínimo privilegio. |
| RNF-04 | Integridad | El sistema debe validar en el servidor todos los datos recibidos y usar consultas parametrizadas. |
| RNF-05 | Trazabilidad | Los registros de auditoría no pueden ser modificados desde la aplicación y se conservan durante 5 años. |
| RNF-06 | Disponibilidad | El sistema debe estar disponible al menos el 99,5 % del tiempo de cada mes. |
| RNF-07 | Recuperación | Ante un desastre, el servicio debe restablecerse en un máximo de 4 horas (RTO) con una pérdida máxima de 24 horas de datos (RPO). |
| RNF-08 | Respaldo | Debe existir un respaldo diario cifrado, con una copia fuera del servidor principal y una prueba de restauración mensual. |
| RNF-09 | Rendimiento | El 95 % de las consultas debe responder en menos de 3 segundos con 100 usuarios concurrentes. |
| RNF-10 | Usabilidad | Un lector debe poder registrar una lectura en un máximo de 4 pasos. |
| RNF-11 | Compatibilidad | La interfaz debe funcionar en navegadores actuales de escritorio y en teléfonos desde 360 px de ancho. |
| RNF-12 | Conectividad | Las lecturas capturadas sin señal deben conservarse en el dispositivo y sincronizarse al recuperar la conexión, sin duplicados. |
| RNF-13 | Mantenibilidad | La lógica de negocio debe tener una cobertura de pruebas automatizadas de al menos 80 %. |
| RNF-14 | Privacidad | Los datos personales deben tratarse conforme a la Ley 8968 de Costa Rica. |

En el prototipo se verifican con pruebas RNF-01 (HTTPS local), 02, 03, 04, 05 (inalterable desde la aplicación), 12 (sin duplicados) y 13. Los demás se justifican en la estrategia de implementación.

## 10. Reglas de negocio

| ID | Área | Regla |
|---|---|---|
| RN-01 | Facturación | Cada factura incluye un cargo base de ₡2 500, aun con consumo de 0 m³. |
| RN-02 | Facturación | El consumo se cobra por tramos progresivos: de 1 a 10 m³ a ₡150 por m³; de 11 a 30 m³ a ₡250; desde 31 m³ a ₡400. |
| RN-03 | Facturación | El consumo es la lectura actual menos la anterior, en metros cúbicos enteros. Se rechaza una lectura actual menor que la anterior. |
| RN-04 | Facturación | Solo se permite una factura por medidor y período mensual. La factura vence 15 días naturales después de emitida. |
| RN-05 | Facturación | Una factura vencida con saldo recibe una sola vez un recargo del 2 % sobre el saldo pendiente. |
| RN-06 | Abonados | Datos obligatorios: nombre (3 a 80 caracteres; letras, espacios, apóstrofo y guion), cédula (9 dígitos, única), teléfono (8 dígitos), correo válido (máximo 100) y dirección (10 a 200). |
| RN-07 | Abonados | La ubicación debe estar dentro de Costa Rica (latitud 8,0 a 11,3 y longitud -86,0 a -82,5). El medidor tiene formato AC-000000 y es único. |
| RN-08 | Pagos | El monto debe ser mayor que cero y no superar el saldo pendiente. Se permiten pagos parciales. La factura queda pagada cuando el saldo llega a cero. |
| RN-09 | Pagos | Una transferencia requiere un número de referencia que no se haya usado antes. |
| RN-10 | Contraseñas | Longitud de 12 a 64 caracteres, sin contener el nombre de usuario y fuera de la lista de contraseñas comunes, que incluye 123456, password y agua2026. |
| RN-11 | Contraseñas | La cuenta se bloquea 15 minutos después de 5 intentos fallidos consecutivos. La contraseña se cambia obligatoriamente cuando hay indicio de compromiso. |
| RN-12 | Sesiones | La sesión expira tras 15 minutos de inactividad o 8 horas en total y queda invalidada al cerrar sesión. |
| RN-13 | Usuarios | El nombre de usuario es único. Todo usuario tiene exactamente un rol y solo el administrador crea usuarios o cambia roles. |
| RN-14 | Permisos | Administrador: usuarios, roles, abonados y auditoría. Cajero: consulta de abonados y facturas, y registro de pagos. Lector: registro de lecturas. Técnico: incidencias, mantenimientos e inventario. Junta directiva: reportes en modo lectura. Abonado: únicamente su propia información. |
| RN-15 | Auditoría | Se registra usuario, fecha, acción, registro afectado, valor anterior y valor nuevo en cambios de abonados, lecturas, facturas, pagos, usuarios y roles. |
| RN-16 | Reportes | La pérdida de agua de un sector es el volumen inyectado en el mes menos el volumen facturado en ese sector. |

## 11. Requisitos técnicos de seguridad

- Consultas siempre parametrizadas.
- Validación en el servidor y lista explícita de campos aceptados (PS-10).
- Cookie de sesión `HttpOnly; Secure; SameSite=Strict`.
- Cabeceras: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`.
- Errores genéricos, sin trazas, SQL ni rutas.
- Nunca devolver `password_hash`.
- Verificar dueño del recurso, no solo el rol.

## 12. Orden de trabajo

- [ ] 1. Proyecto configurado y una prueba de humo
- [ ] 2. Pruebas unitarias escritas, funciones vacías que lanzan "no implementado"
- [ ] 3. **Captura 1: todo en rojo** y commit
- [ ] 4. Implementar la lógica de negocio hasta verde
- [ ] 5. Base de datos y API: pruebas integrales
- [ ] 6. Vistas y pruebas de seguridad
- [ ] 7. Refactor con todo en verde
- [ ] 8. ZAP, sqlmap y Wireshark
- [ ] 9. Completar el documento (resultados y partes 3 a 6)

Para la parte 3, las pruebas integrales y de seguridad también se escriben antes de su código. La captura en rojo debe incluir las 40, así que primero se escriben todas y después se implementa.