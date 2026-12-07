# specifies.md: plan de pruebas y avance

Documentos relacionados: [approach.md](approach.md) y [schemas.md](schemas.md).

## 1. Indicaciones

- No mezclar objetivos: unitaria (una función aislada), integral (componentes juntos), seguridad (intentar vulnerar).
- El nombre de cada prueba inicia con su ID, por ejemplo `PU-01 factura sin consumo`.
- Patrón AAA (Arrange, Act, Assert).
- TDD: rojo, verde y refactor, con commit en cada fase.
- Cada caso es independiente: base en memoria nueva y reloj controlado.
- Pruebas de seguridad solo contra la aplicación local y con datos ficticios.
- El resultado esperado no se cambia para que la prueba pase; si una regla cambia, se actualiza también el Word.
- Sufijos: `.spec.ts` para unitarias (junto al código) y `.e2e.ts` para integrales.
- Ejecutar: `bun run test --reporter=verbose`

## 2. Resumen de avance

| Tipo | Total | Escritas | En rojo | En verde |
|---|---|---|---|---|
| Unitarias | 24 | 24 | 0 | 24 |
| Integrales | 6 | 6 | 0 | 6 |
| Seguridad | 10 | 10 | 0 | 10 |
| **Total** | 40 | 40 | 0 | 40 |

### Guía para las unitarias

Las escribe el compañero. El tag `tdd-red` tiene las firmas lanzando `not implemented`: crear las pruebas sobre ese commit para la captura en rojo (`git switch -c unit-tests tdd-red`, luego `bun run test:unit`) y después integrarlas en `main`.

| Casos | Funciones |
|---|---|
| PU-01 a PU-04 | `calculateTotal` |
| PU-05 | `calculateConsumption` |
| PU-06 | `applyLateFee` |
| PU-07 a PU-11 | `validateClient` |
| PU-12 a PU-15 | `applyPayment` |
| PU-16, PU-17 | `validatePassword` |
| PU-18, PU-19 | `UserAccountService.create` (con `createTestContext` y `TOKENS.userAccounts`) |
| PU-20 | `UserAccountService.authenticate` y `context.clock`; o `registerFailedAttempt` e `isLocked` |
| PU-21 a PU-23 | `can` |
| PU-24 | `canAccessClientData` |

Marcar en las matrices: ⬜ pendiente, 🔴 en rojo, ✅ en verde.

## 3. Pruebas unitarias

### Cálculo de facturación (`source/app/water-billing/water-billing.rules.spec.ts`)

- [x] **PU-01** Factura sin consumo. Datos: Consumo de 0 m³. Esperado: Total de ₡2 500.
- [x] **PU-02** Límite superior del primer tramo. Datos: Consumo de 10 m³. Esperado: Total de ₡4 000.
- [x] **PU-03** Inicio del segundo tramo. Datos: Consumo de 11 m³. Esperado: Total de ₡4 250.
- [x] **PU-04** Inicio del tercer tramo. Datos: Consumo de 31 m³. Esperado: Total de ₡9 400.
- [x] **PU-05** Lectura actual menor que la anterior. Datos: Anterior: 150. Actual: 140. Esperado: Se lanza un error de lectura inválida y no se calcula el monto.
- [x] **PU-06** Recargo por factura vencida. Datos: Saldo de ₡9 000. Esperado: El saldo queda en ₡9 180 y la segunda aplicación no lo cambia.

### Validación de datos de clientes (`source/app/client-record/client-record.rules.spec.ts`)

- [x] **PU-07** Abonado con datos válidos. Datos: Nombre: María Rojas Solís. Cédula: 204560789. Teléfono: 88887777. Correo: maria@correo.com. Dirección: 200 m norte de la escuela central. Ubicación: 10,32 y -84,43. Medidor: AC-000123. Esperado: Resultado válido y lista de errores vacía.
- [x] **PU-08** Cédula y teléfono con formato incorrecto. Datos: Cédula: 20456A. Teléfono: 8888. Esperado: Resultado inválido con un error para cada campo.
- [x] **PU-09** Longitud máxima del nombre. Datos: Un nombre de 80 letras y otro de 81. Esperado: El de 80 se acepta y el de 81 se rechaza.
- [x] **PU-10** Caracteres no permitidos en el nombre. Datos: Nombre: `<script>alert(1)</script>`. Esperado: Resultado inválido con error en el nombre.
- [x] **PU-11** Ubicación fuera de Costa Rica. Datos: Latitud 40,41 y longitud -3,70. Esperado: Resultado inválido con error de ubicación.

### Registro de pagos (`source/app/bill-payment/bill-payment.rules.spec.ts`)

- [x] **PU-12** Pago total. Datos: Monto ₡9 000 en efectivo. Esperado: Saldo ₡0 y estado pagada.
- [x] **PU-13** Pago parcial. Datos: Monto ₡4 000 en efectivo. Esperado: Saldo ₡5 000 y estado pendiente.
- [x] **PU-14** Montos no permitidos. Datos: Montos ₡0, -₡500 y ₡9 001. Esperado: Los tres se rechazan y el saldo no cambia.
- [x] **PU-15** Transferencia sin referencia o repetida. Datos: Una transferencia sin referencia y otra con TR-1001. Esperado: Ambas se rechazan.

### Gestión de usuarios (`source/app/user-account/user-account.rules.spec.ts`)

- [x] **PU-16** Rechazo de contraseñas débiles. Datos: 123456, password y agua2026. Esperado: Las tres se rechazan.
- [x] **PU-17** Longitud mínima de contraseña. Datos: Una clave de 11 caracteres y otra de 12, ambas fuera de la lista común. Esperado: La de 11 se rechaza y la de 12 se acepta.
- [x] **PU-18** Almacenamiento con hash. Datos: Usuario jmora con una contraseña válida. Esperado: Se guarda un hash Argon2id distinto del texto ingresado.
- [x] **PU-19** Nombre de usuario duplicado. Datos: Nuevo usuario jmora. Esperado: Se rechaza y no se crea un segundo registro.
- [x] **PU-20** Bloqueo por intentos fallidos. Datos: Cinco contraseñas incorrectas y luego la correcta. Esperado: La cuenta queda bloqueada y la correcta se rechaza hasta cumplirse 15 minutos.

### Control de permisos (`source/core/access-policy/access-policy.rules.spec.ts`)

- [x] **PU-21** Cajero registra pagos. Datos: Rol cajero, acción registrar pago. Esperado: Permitido.
- [x] **PU-22** Cajero no administra usuarios. Datos: Rol cajero, acciones crear usuario y cambiar rol. Esperado: Ambas denegadas.
- [x] **PU-23** Junta directiva en solo lectura. Datos: Rol junta: ver reportes y registrar pago. Esperado: Ver reportes se permite y registrar pago se deniega.
- [x] **PU-24** Abonado limitado a sus datos. Datos: Abonado A consulta una factura propia y una de B. Esperado: La propia se permite y la ajena se deniega.

## 4. Pruebas integrales (`testing/e2e/*.e2e.ts`)

### PI-01. Registro de lectura y generación de factura

- [x] Escrita y en verde
- Módulos: Lecturas, facturación, auditoría y base de datos.
- Dependencias: Base SQLite de prueba, tarifa cargada y sesión de lector.
- Precondición: Existe el medidor AC-000123 con lectura anterior de 100.
- Flujo:
  1. Iniciar sesión como lector.
  2. Enviar la lectura 125 para el período 2026-12.
  3. Consultar la factura generada.
  4. Enviar otra lectura para el mismo período.
- Esperado: Se guarda la lectura, se genera una sola factura de ₡7 750 por 25 m³ y el segundo envío se rechaza.

### PI-02. Pago registrado y actualización del estado de cuenta

- [x] Escrita y en verde
- Módulos: Pagos, facturación, estado de cuenta, auditoría y base de datos.
- Dependencias: Factura generada y sesión de cajero.
- Precondición: Factura pendiente con saldo de ₡7 750.
- Flujo:
  1. Registrar un pago de ₡3 000.
  2. Consultar el estado de cuenta.
  3. Registrar un pago de ₡4 750.
  4. Consultar el estado de cuenta y la auditoría.
- Esperado: El saldo baja a ₡4 750 y luego a ₡0, la factura queda pagada y cada pago aparece en la auditoría con su usuario.

### PI-03. Creación de usuario y asignación de permisos

- [x] Escrita y en verde
- Módulos: Usuarios, autenticación, roles y base de datos.
- Dependencias: Sesión de administrador.
- Precondición: No existe el usuario cmendez.
- Flujo:
  1. Crear el usuario cmendez con rol cajero.
  2. Iniciar sesión con la cuenta nueva.
  3. Registrar un pago válido.
  4. Intentar crear otro usuario.
- Esperado: El usuario inicia sesión, puede registrar el pago y recibe HTTP 403 al intentar crear usuarios.

### PI-04. Consulta de información en el portal del abonado

- [x] Escrita y en verde
- Módulos: Portal, autenticación, abonados, facturación y pagos.
- Dependencias: Abonado con usuario, dos facturas y un pago.
- Precondición: Los datos de prueba están cargados.
- Flujo:
  1. Iniciar sesión como abonado.
  2. Abrir el estado de cuenta.
  3. Consultar recibos e historial de consumo.
  4. Comparar con los registros de la base.
- Esperado: Se muestran únicamente sus recibos, con consumo, pagos y saldo iguales a los de la base de datos.

### PI-05. Sincronización de lecturas pendientes

- [x] Escrita y en verde
- Módulos: Sincronización, lecturas, facturación y base de datos.
- Dependencias: Sesión de lector y dos medidores registrados.
- Precondición: Hay un lote de dos lecturas capturadas sin conexión.
- Flujo:
  1. Enviar el lote al servidor.
  2. Reenviar el mismo lote simulando una respuesta perdida.
  3. Consultar lecturas y facturas.
- Esperado: Quedan dos lecturas y dos facturas; el reenvío no crea duplicados.

### PI-06. Cambio de datos de un abonado y registro de auditoría

- [x] Escrita y en verde
- Módulos: Abonados, auditoría, autenticación y base de datos.
- Dependencias: Sesión de administrador.
- Precondición: Existe un abonado con teléfono 88887777.
- Flujo:
  1. Cambiar el teléfono a 89996666.
  2. Consultar la auditoría del abonado.
  3. Intentar modificar o borrar ese registro desde la API.
- Esperado: La auditoría muestra usuario, fecha, valor anterior y nuevo, y no existe forma de alterarla desde la aplicación.

## 5. Pruebas de seguridad (`secure/`)

### PS-01. Inyección SQL en el inicio de sesión

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: SQL Injection
- Técnica: Inyección de carga maliciosa en el campo de usuario.
- Herramientas: Vitest y sqlmap
- Precondición: Aplicación local con datos de prueba.
- Pasos:
  1. Enviar como usuario ' OR '1'='1' -- con cualquier contraseña.
  2. Revisar código de respuesta y sesión.
  3. Analizar el endpoint con sqlmap.
- Evidencia: Salida de la prueba en Vitest y reporte de sqlmap.
- Esperado: HTTP 400 o 401, sin sesión creada ni detalles de la base; sqlmap no encuentra parámetros inyectables.

### PS-02. Inyección SQL en la búsqueda de abonados

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: SQL Injection
- Técnica: Carga siempre verdadera y sentencia apilada en el parámetro de búsqueda.
- Herramientas: Vitest y sqlmap
- Precondición: Sesión de cajero y abonados cargados.
- Pasos:
  1. Buscar con ' OR '1'='1.
  2. Buscar con '; DROP TABLE abonados; --.
  3. Verificar que la tabla conserve sus registros.
- Evidencia: Respuestas del endpoint y conteo de registros antes y después.
- Esperado: El texto se trata como dato: no se listan todos los abonados y la tabla permanece intacta.

### PS-03. XSS almacenado en la dirección del abonado

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Cross Site Scripting (XSS)
- Técnica: Almacenamiento de código en un campo de texto libre que luego muestra el portal.
- Herramientas: Vitest, navegador y OWASP ZAP
- Precondición: Sesión de administrador y abonado con acceso al portal.
- Pasos:
  1. Guardar como dirección `<img src=x onerror=alert(1)>`.
  2. Abrir el portal con ese abonado.
  3. Inspeccionar el HTML y las cabeceras.
- Evidencia: Captura de la página y del código fuente, y alertas de ZAP.
- Esperado: El contenido aparece como texto escapado, no se ejecuta y la respuesta incluye Content-Security-Policy.

### PS-04. Fuerza bruta contra el inicio de sesión

- [x] Automatizada en verde
- Categoría: Fuerza Bruta
- Técnica: Ataque de diccionario automatizado contra una cuenta.
- Herramientas: Vitest o script en Bun
- Precondición: Usuario activo de prueba.
- Pasos:
  1. Enviar 5 contraseñas incorrectas.
  2. Enviar la contraseña correcta.
  3. Revisar la auditoría.
- Evidencia: Secuencia de respuestas y registro del bloqueo.
- Esperado: La cuenta se bloquea, la contraseña correcta se rechaza durante 15 minutos, el mensaje no revela si el usuario existe y el evento queda registrado.

### PS-05. Escalamiento vertical de privilegios

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Escalamiento de privilegios
- Técnica: Invocación directa de funciones de administrador con una sesión de cajero.
- Herramientas: Vitest y curl
- Precondición: Sesión válida de cajero.
- Pasos:
  1. Enviar la creación de un usuario administrador.
  2. Intentar cambiar el propio rol a administrador.
  3. Consultar usuarios y roles.
- Evidencia: Peticiones, respuestas y estado de la tabla de usuarios.
- Esperado: HTTP 403 en ambos intentos y ningún cambio de datos.

### PS-06. Cierre y expiración de sesión

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Gestión de sesiones
- Técnica: Reutilización de un identificador de sesión cerrado o vencido.
- Herramientas: Vitest y navegador
- Precondición: Usuario autenticado y reloj controlado.
- Pasos:
  1. Iniciar sesión y guardar la cookie.
  2. Cerrar sesión y reutilizarla.
  3. Crear otra sesión, avanzar 16 minutos y usarla.
  4. Inspeccionar los atributos de la cookie.
- Evidencia: Respuestas del servidor y cabecera Set-Cookie.
- Esperado: HTTP 401 en ambos reusos; la cookie tiene HttpOnly, Secure y SameSite=Strict.

### PS-07. Acceso a la factura de otro abonado

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Exposición de información sensible
- Técnica: Referencia directa insegura: cambio del identificador en la dirección.
- Herramientas: Vitest y navegador
- Precondición: Abonados A y B con facturas.
- Pasos:
  1. Iniciar sesión como A.
  2. Solicitar la factura de B cambiando el identificador.
  3. Repetir sin sesión.
- Evidencia: Peticiones y respuestas de ambos intentos.
- Esperado: HTTP 403 o 404 con sesión ajena y 401 sin sesión, sin datos de B.

### PS-08. Datos sensibles en respuestas y errores

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Exposición de información sensible
- Técnica: Revisión de respuestas y provocación de errores con datos malformados.
- Herramientas: Vitest y OWASP ZAP
- Precondición: Sesión de administrador.
- Pasos:
  1. Consultar la lista de usuarios.
  2. Enviar un cuerpo JSON malformado.
  3. Escanear la aplicación con ZAP.
- Evidencia: Cuerpo de las respuestas y reporte de ZAP.
- Esperado: Ninguna respuesta incluye contraseñas, hashes, consultas SQL ni trazas; los errores son genéricos.

### PS-09. Cifrado de las comunicaciones

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Comunicaciones inseguras
- Técnica: Captura de tráfico y petición por HTTP sin cifrar.
- Herramientas: curl y Wireshark
- Precondición: Aplicación publicada localmente detrás de HTTPS.
- Pasos:
  1. Solicitar el inicio de sesión por HTTP.
  2. Capturar el tráfico de un acceso por HTTPS.
  3. Revisar versión de TLS y cabecera HSTS.
- Evidencia: Salida de curl y captura de Wireshark.
- Esperado: HTTP redirige sin procesar credenciales, el tráfico no es legible, se usa TLS 1.2 o superior y se envía HSTS.

### PS-10. Manipulación del monto de un pago

- [x] Automatizada en verde
- [ ] Verificación con herramienta externa
- Categoría: Manipulación de parámetros
- Técnica: Alteración del cuerpo de la petición con montos y campos no permitidos.
- Herramientas: Vitest y OWASP ZAP
- Precondición: Sesión de cajero y factura con saldo de ₡9 000.
- Pasos:
  1. Enviar un monto de -₡5 000.
  2. Enviar un pago de ₡1 agregando saldo: 0 y estado: pagada.
  3. Consultar la factura.
- Evidencia: Peticiones alteradas, respuestas y estado de la factura.
- Esperado: El monto negativo se rechaza, los campos extra se ignoran o rechazan y solo el pago válido reduce el saldo, que queda en ₡8 999.

PS-09: en Vitest se verifica la cabecera HSTS; la redirección, TLS y la captura se comprueban a mano con Caddy, curl y Wireshark.

## 6. Matriz de casos

| ID | Caso | Cubre | Estado |
|---|---|---|---|
| PU-01 | Factura sin consumo | RF-06, RN-01, V-10 | ✅ |
| PU-02 | Límite superior del primer tramo | RF-06, RN-02, V-10 | ✅ |
| PU-03 | Inicio del segundo tramo | RF-06, RN-02, V-10 | ✅ |
| PU-04 | Inicio del tercer tramo | RF-06, RN-02, V-10 | ✅ |
| PU-05 | Lectura actual menor que la anterior | RF-04, RN-03, V-01 | ✅ |
| PU-06 | Recargo por factura vencida | RF-06, RN-05, V-10 | ✅ |
| PU-07 | Abonado con datos válidos | RF-01, RN-06, RN-07, V-01 | ✅ |
| PU-08 | Cédula y teléfono con formato incorrecto | RF-01, RN-06, V-01 | ✅ |
| PU-09 | Longitud máxima del nombre | RF-01, RN-06, V-01 | ✅ |
| PU-10 | Caracteres no permitidos en el nombre | RF-01, RN-06, V-01 | ✅ |
| PU-11 | Ubicación fuera de Costa Rica | RF-02, RN-07, V-01 | ✅ |
| PU-12 | Pago total | RF-07, RF-09, RN-08, V-10 | ✅ |
| PU-13 | Pago parcial | RF-07, RF-09, RN-08, V-10 | ✅ |
| PU-14 | Montos no permitidos | RF-07, RN-08, V-01 | ✅ |
| PU-15 | Transferencia sin referencia o repetida | RF-08, RN-09, V-09 | ✅ |
| PU-16 | Rechazo de contraseñas débiles | RF-18, RN-10, V-12 | ✅ |
| PU-17 | Longitud mínima de contraseña | RF-18, RN-10, V-12 | ✅ |
| PU-18 | Almacenamiento con hash | RF-18, RNF-02, V-12 | ✅ |
| PU-19 | Nombre de usuario duplicado | RF-18, RN-13, V-14 | ✅ |
| PU-20 | Bloqueo por intentos fallidos | RF-19, RN-11, V-13 | ✅ |
| PU-21 | Cajero registra pagos | RF-20, RN-14, V-14 | ✅ |
| PU-22 | Cajero no administra usuarios | RF-20, RN-13, RN-14, V-14 | ✅ |
| PU-23 | Junta directiva en solo lectura | RF-17, RF-20, RN-14, V-14 | ✅ |
| PU-24 | Abonado limitado a sus datos | RF-10, RN-14, V-03 | ✅ |
| PI-01 | Registro de lectura y generación de factura | RF-04, RF-06, RN-02, RN-04, V-10 | ✅ |
| PI-02 | Pago registrado y actualización del estado de cuenta | RF-07, RF-09, RF-03, RN-08, RN-15, V-09 | ✅ |
| PI-03 | Creación de usuario y asignación de permisos | RF-18, RF-19, RF-20, RN-13, RN-14, V-14 | ✅ |
| PI-04 | Consulta de información en el portal del abonado | RF-10, RF-03, RN-14, V-03 | ✅ |
| PI-05 | Sincronización de lecturas pendientes | RF-05, RF-06, RNF-12, RN-04, V-06 | ✅ |
| PI-06 | Cambio de datos de un abonado y registro de auditoría | RF-01, RF-21, RN-15, V-09 | ✅ |
| PS-01 | Inyección SQL en el inicio de sesión | V-01 | ✅ |
| PS-02 | Inyección SQL en la búsqueda de abonados | V-01 | ✅ |
| PS-03 | XSS almacenado en la dirección del abonado | V-01 | ✅ |
| PS-04 | Fuerza bruta contra el inicio de sesión | V-12 y V-13 | ✅ |
| PS-05 | Escalamiento vertical de privilegios | V-14 | ✅ |
| PS-06 | Cierre y expiración de sesión | V-13 | ✅ |
| PS-07 | Acceso a la factura de otro abonado | V-03 | ✅ |
| PS-08 | Datos sensibles en respuestas y errores | V-01 y V-12 | ✅ |
| PS-09 | Cifrado de las comunicaciones | V-04 | ✅ |
| PS-10 | Manipulación del monto de un pago | V-01 | ✅ |

## 7. Trazabilidad: requerimientos

| Requerimiento | Casos |
|---|---|
| RF-01 | PU-07, PU-08, PU-09, PU-10, PI-06 |
| RF-02 | PU-11 |
| RF-03 | PI-02, PI-04 |
| RF-04 | PU-05, PI-01 |
| RF-05 | PI-05 |
| RF-06 | PU-01, PU-02, PU-03, PU-04, PU-06, PI-01, PI-05 |
| RF-07 | PU-12, PU-13, PU-14, PI-02 |
| RF-08 | PU-15 |
| RF-09 | PU-12, PU-13, PI-02 |
| RF-10 | PU-24, PI-04 |
| RF-11 | Sin caso |
| RF-12 | Sin caso |
| RF-13 | Sin caso |
| RF-14 | Sin caso |
| RF-15 | Sin caso |
| RF-16 | Sin caso |
| RF-17 | PU-23 |
| RF-18 | PU-16, PU-17, PU-18, PU-19, PI-03 |
| RF-19 | PU-20, PI-03 |
| RF-20 | PU-21, PU-22, PU-23, PI-03 |
| RF-21 | PI-06 |

## 8. Trazabilidad: reglas de negocio

| Regla | Casos |
|---|---|
| RN-01 | PU-01 |
| RN-02 | PU-02, PU-03, PU-04, PI-01 |
| RN-03 | PU-05 |
| RN-04 | PI-01, PI-05 |
| RN-05 | PU-06 |
| RN-06 | PU-07, PU-08, PU-09, PU-10 |
| RN-07 | PU-07, PU-11 |
| RN-08 | PU-12, PU-13, PU-14, PI-02, PS-10 |
| RN-09 | PU-15 |
| RN-10 | PU-16, PU-17, PS-04 |
| RN-11 | PU-20, PS-04 |
| RN-12 | PS-06 |
| RN-13 | PU-19, PU-22, PI-03, PS-05 |
| RN-14 | PU-21, PU-22, PU-23, PU-24, PI-03, PI-04, PS-05, PS-07 |
| RN-15 | PI-02, PI-06 |
| RN-16 | Sin caso |

## 9. Trazabilidad: vulnerabilidades

| Vulnerabilidad | Nombre | Casos |
|---|---|---|
| V-01 | Falta de validación de entradas | PU-05, PU-07, PU-08, PU-09, PU-10, PU-11, PU-14, PS-01, PS-02, PS-03, PS-08, PS-10 |
| V-02 | Aplicaciones sin actualizar | Sin caso |
| V-03 | Consulta de información ajena en el portal | PU-24, PI-04, PS-07 |
| V-04 | Conexiones sin cifrado ni VPN | PS-09 |
| V-05 | Servidor central expuesto a Internet | Sin caso |
| V-06 | Sincronización móvil desprotegida | PI-05 |
| V-07 | Respaldo conectado al servidor principal | Sin caso |
| V-08 | Sin redundancia ni recuperación ante desastres | Sin caso |
| V-09 | Ausencia de auditoría y monitoreo | PU-15, PI-02, PI-06 |
| V-10 | Procesos manuales y hojas de cálculo | PU-01, PU-02, PU-03, PU-04, PU-06, PU-12, PU-13, PI-01 |
| V-11 | Dispositivos de campo sin control | Sin caso |
| V-12 | Contraseñas débiles | PU-16, PU-17, PU-18, PS-04, PS-08 |
| V-13 | Sin expiración ni bloqueo de cuentas | PU-20, PS-04, PS-06 |
| V-14 | Privilegios excesivos | PU-19, PU-21, PU-22, PU-23, PI-03, PS-05 |

## 10. Evidencias para el documento

- [x] Captura 1 de TDD: todas las pruebas en rojo
- [ ] Captura 2 de TDD: código cambiado
- [x] Captura 3 de TDD: todas en verde
- [x] Resultado de las unitarias
- [ ] Resultado de las integrales
- [ ] Resultado de las de seguridad
- [ ] Resumen de ZAP, sqlmap y Wireshark
- [ ] Cobertura y tiempos de ejecución (partes 4, 5 y 6)