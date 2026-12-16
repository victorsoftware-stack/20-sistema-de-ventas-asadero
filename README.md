# 🔥 Biti Asadero — Sistema de Ventas Online, POS y Administración

Aplicación web full-stack 100 % Open Source y de costo cero para **Biti Asadero**, especializada en cortes de pollo asado al carbón de encina. Diseñada con estética **Rústica al Carbón**, soporte completo **Light / Dark Mode**, multi-idioma **Español / Inglés (`ES` / `EN`)**, moneda en formato español (`EUR €`), módulo **POS**, pedidos directos por **WhatsApp**, controles **OWASP Top 10** y CI/CD en GitHub Actions + Vercel.

---

## Stack Tecnológico (100 % Gratuito)

- **Framework Full-Stack:** Next.js 16 (App Router) + React 19 + TypeScript estricto
- **Estilos:** Tailwind CSS v4 (Mobile-First, Modo Día/Noche automático y persistente)
- **Base de Datos:** Neon PostgreSQL (Free Tier) + Drizzle ORM
- **Autenticación & RBAC:** Sesiones JWT firmadas (`jose`, cookies `HttpOnly`, `SameSite=Lax`, `Secure`) + hashing `bcryptjs` con roles `CUSTOMER`, `CASHIER` y `ADMIN`
- **Validación y Seguridad:** Zod + Rate Limiting + CSRF Same-Origin + Cabeceras HTTP OWASP
- **Pruebas:** Vitest + Testing Library (Integración) y Playwright (E2E)
- **CI/CD y Hosting:** GitHub Actions (Lint, Type-Check, Vitest, Playwright, `npm audit`, Semgrep SAST, OWASP ZAP Baseline) + Vercel Hobby

---

## Funcionalidades Principales

1. **Tienda Online y Menú Personalizable (`/`)**
   - Catálogo de cortes de pollo asado (pollo entero al espiedo, medio pollo, cuarto de pollo, alitas a la parrilla, combos familiares, guarniciones y bebidas).
   - Búsqueda en tiempo real, filtros por categoría, rango de precio y destacados.
   - Modal de personalización de adobos/salsas, guarniciones extra y notas para el parrillero.
   - Carrito persistente, cálculo automático de envío gratis desde `25,00 €`, IVA incluido (10 %), checkout online y envío formateado directo por **WhatsApp (`wa.me`)**.
2. **Módulo POS — Caja y Parrilla (`/pos`)**
   - Acceso exclusivo para `CASHIER` y `ADMIN`.
   - Toma rápida de pedidos para Mesa, Para Llevar o Domicilio.
   - Cálculo de efectivo recibido y cambio a devolver, tablero de cola de parrilla (`Pendiente` → `En Parrilla` → `Listo` → `Entregado`) e impresión de ticket de comanda.
3. **Panel de Administración (`/admin`)**
   - Acceso exclusivo para `ADMIN`.
   - KPIs de ventas e inventario, CRUD completo de productos, gestión de pedidos y administración de roles de usuario.
4. **Historial del Cliente (`/orders`)**
   - Seguimiento en tiempo real del estado de los pedidos propios del cliente.

---

## Seguridad (OWASP Top 10)

- **A01 Broken Access Control:** Protección en capa de red (`src/proxy.ts`), Server Components y API Routes (`requireRole`), además de aislamiento de pedidos por `userId` para evitar IDOR.
- **A02 Cryptographic Failures:** Contraseñas con `bcrypt` (factor 12), cookies `HttpOnly` firmadas con HMAC HS256 y cero secretos expuestos en el código.
- **A03 Injection / XSS:** Consultas parametrizadas mediante Drizzle ORM, validación estricta con Zod en cliente y servidor y rechazo de esquemas peligrosos (`javascript:`).
- **A04 Insecure Design:** Recálculo autoritativo de precios, modificadores, envío y stock estrictamente en servidor.
- **A05 Security Misconfiguration:** Cabeceras `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` y `Strict-Transport-Security`.
- **A07 Auth & Rate Limiting:** Control de tasa por IP en login, registro y creación de pedidos, además de verificación CSRF Same-Origin en mutaciones.

---

## Configuración Local

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno y completar DATABASE_URL y AUTH_SECRET
cp .env.example .env.local

# 3. Sincronizar esquema en Neon y cargar menú inicial
npm run db:push
npm run db:seed

# 4. Ejecutar en desarrollo
npm run dev
```

---

## Pruebas y Auditoría

```bash
npm run lint           # ESLint
npm run type-check     # TypeScript strict
npm test               # Pruebas de integración (Vitest + Testing Library)
npm run test:e2e       # Pruebas funcionales E2E y cabeceras OWASP (Playwright)
npm run security:audit # Auditoría de dependencias npm
```
