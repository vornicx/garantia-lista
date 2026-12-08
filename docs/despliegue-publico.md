# Despliegue público — pendiente de autorización

No ejecutar hasta que Vadim apruebe nombre, titular legal, contacto y publicación.

## Opción recomendada para MVP: Render web service

Ventaja: ejecuta el backend de captura de leads sin gestionar servidor. Coste inicial 0 € si el plan gratuito sigue disponible. Limitación: el servicio gratuito puede dormir y SQLite no es una estrategia duradera de persistencia.

Pasos:

1. Crear/pushear el repositorio `garantia-lista`.
2. En Render: **New → Blueprint** y conectar el repo. `render.yaml` ya define runtime Python, `HOST=0.0.0.0` y arranque con `$PORT`.
3. Configurar `ADMIN_TOKEN` como secret en Render.
4. Desplegar y comprobar `/api/health`, `/`, `/app`, `/privacidad.html` y un POST de prueba a `/api/leads`.
5. Exportar/bajar leads periódicamente con `/api/admin/leads` hasta moverlos a una base de datos gestionada.

Antes de hacerlo público:

- completar `aviso-legal.html` y `privacidad.html` con el titular real;
- configurar un email comercial;
- decidir política de conservación de leads;
- revisar copy y precio;
- probar en móvil y escritorio con datos ficticios.

## Opción posterior: Cloudflare Pages + Workers/Supabase

Mejor arquitectura si valida:

- Pages para estáticos;
- Workers o pequeño backend para leads;
- Supabase/Postgres para leads y cuentas;
- Stripe/LemonSqueezy cuando haya cobro automático.

No empezar por aquí: añade cuentas y complejidad antes de validar venta manual.

## Dominio

No comprar dominio todavía. Se puede validar con el subdominio gratuito del hosting. Comprar dominio solo si el primer piloto confirma valor o si Vadim decide proteger la marca tras comprobar OEPM/EUIPO.
