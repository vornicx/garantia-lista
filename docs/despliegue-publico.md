# Despliegue público

Publicación del repo autorizada por Vadim y ejecutada en `vornicx/garantia-lista`. La publicación web sigue condicionada a completar identidad legal/contacto y activar GitHub Pages.

## Opción activa para MVP: GitHub Pages estático

Ventaja: coste 0 €, sin backend que operar y suficiente para demo local-first. Limitación: el formulario no puede guardar leads en servidor; si falla el endpoint, la landing ofrece enviar el interés por email al contacto público.

Pasos restantes:

1. Activar Pages en `https://github.com/vornicx/garantia-lista/settings/pages` eligiendo **GitHub Actions** como fuente.
2. Configurar variables del repo en `Settings → Secrets and variables → Actions → Variables`:
   - `PUBLIC_CONTACT_EMAIL`
   - `PUBLIC_OPERATOR_NAME`
   - `PUBLIC_OPERATOR_TAX_ID`
   - `PUBLIC_OPERATOR_ADDRESS`
   - `PUBLIC_OPERATOR_REGISTRY` — por ejemplo, los datos registrales de la sociedad o “no inscrito en Registro Mercantil” si es correcto para el titular.
3. Reejecutar el workflow **Deploy static site**. El build falla deliberadamente si falta cualquiera de esos datos para no publicar aviso legal incompleto.
4. Comprobar `/`, `/app/`, `/demo-expediente.zip`, `/aviso-legal.html` y `/privacidad.html` en la URL resultante, prevista como `https://vornicx.github.io/garantia-lista/`.

## Opción posterior: backend de leads

Render u otro backend ligero puede activar captura automática de leads cuando haya identidad legal, email operativo y política de conservación confirmada. `render.yaml` queda preparado, pero no es necesario para el primer contacto outbound.

Si se usa Render:

1. **New → Blueprint** y conectar el repo.
2. Configurar `ADMIN_TOKEN` como secret.
3. Comprobar `/api/health`, `/`, `/app`, `/privacidad.html` y un POST de prueba a `/api/leads`.
4. Exportar leads periódicamente con `/api/admin/leads` hasta moverlos a una base de datos gestionada.

## Opción posterior si valida: Cloudflare Pages + Workers/Supabase

- Pages para estáticos;
- Workers o pequeño backend para leads;
- Supabase/Postgres para leads y cuentas;
- Stripe/LemonSqueezy cuando haya cobro automático.

No empezar por aquí: añade cuentas y complejidad antes de validar venta manual.

## Dominio

No comprar dominio todavía. Se puede validar con el subdominio gratuito del hosting. Comprar dominio solo si el primer piloto confirma valor o si Vadim decide proteger la marca tras comprobar OEPM/EUIPO.
