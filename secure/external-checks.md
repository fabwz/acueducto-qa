# Verificaciones externas

Solo contra la aplicación local y con datos ficticios. Estas herramientas no están instaladas en el repositorio y ninguna se ha ejecutado todavía.

Preparación: definir `ADMIN_USERNAME` y `ADMIN_PASSWORD` en `.env`, ejecutar `bun run start` y, para PS-09, `caddy run --config secure/https-proxy/Caddyfile`.

## sqlmap (PS-01, PS-02)

```bash
sqlmap -u "http://127.0.0.1:3000/auth/login" --data '{"username":"a","password":"b"}' \
  --headers "Content-Type: application/json" -p username --ignore-code 401 --batch

# La cookie sale del Set-Cookie de un inicio de sesión como cajero o administrador.
sqlmap -u "http://127.0.0.1:3000/clients?search=a" --cookie "session=<token>" -p search --batch
```

La sesión vence tras 15 minutos sin actividad.

## curl (PS-05, PS-09)

```bash
curl -i http://localhost/login                      # debe redirigir a HTTPS
curl -vk --tlsv1.2 https://localhost/login          # versión TLS y cabecera HSTS
curl -ik -X PATCH https://localhost/users/2/role -H "Content-Type: application/json" \
  -H "Cookie: session=<token de cajero>" -d '{"role":"administrator"}'   # 403
```

## OWASP ZAP (PS-03, PS-08, PS-10)

Escaneo automático sobre `https://localhost`, y revisión manual de `/portal` y `POST /payments` con una sesión.

## Wireshark (PS-09)

Capturar en la interfaz loopback con el filtro `tcp.port == 443` durante un inicio de sesión: las credenciales no deben ser legibles.
