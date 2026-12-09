# Validación inicial de mercado — GarantíaLista

Fecha: 2026-12-09. Estado: investigación rápida, no entrevistas con clientes.

## Hipótesis

Instaladores pequeños de aerotermia/HVAC pierden tiempo y dinero cuando una reclamación de garantía a fabricante o distribuidor se retrasa o rechaza por documentación incompleta: número de serie, factura/albarán, fecha de instalación, puesta en marcha, fotos y descripción de avería.

La cuña no es “otro field service”. Es un expediente de evidencia ligero, móvil y local, adaptado al flujo español/europeo.

## Evidencia pública encontrada

### Dolor real y coste visible

- WarrantyCatch, producto estadounidense dirigido a HVAC, afirma que solo un 12–18 % de reclamaciones elegibles se recuperan de media y que una empresa mediana puede dejar más de 24.000 USD al año sin recuperar. Son cifras del propio vendedor, no verificación independiente: sirven como señal de dolor, no como verdad cuantificada.
- El mismo producto cobra 79 USD/mes para 1–5 técnicos y 149 USD/mes para 6–15. Esto prueba que al menos un competidor considera que hay disposición de pago recurrente.
- FSM Flow y Opsler cubren garantías dentro de suites de field service, pero son más amplias y no están centradas en el instalador español pequeño ni en un expediente local/exportable.

Fuentes:
- https://warrantycatch.com/
- https://fsmflow.com/solutions/warranty-recall
- https://opsler.com/features/warranty-management/

### Fabricantes sí piden evidencia documental

- Rointe indica que la documentación acreditativa puede incluir factura, certificado de instalación, documento de puesta en marcha, acta de entrega, albarán u otra documentación razonablemente aceptada. También se reserva calcular la garantía desde fabricación/lote si no hay prueba suficiente.
- LG exige justificante de compra original o albarán con modelo; si el número de serie está desfigurado, falta o es ilegible, la garantía puede quedar anulada salvo otro medio de prueba válido.
- Panasonic indica que las reparaciones en garantía se gestionan a través del distribuidor/tienda o servicio técnico autorizado.
- Daikin ofrece registro Stand By Me mediante código de puesta en marcha o registro manual con números de serie, dirección de instalación y factura legible; no equivale a probar que toda reclamación lo exija, pero confirma la importancia operativa de esos datos.
- Hay casos públicos de usuarios e instalaciones discutiendo denegaciones por falta de puesta en marcha, legalización o documentación; son anécdotas, no prevalencia. En Solarweb aparecen disputas sobre puesta en marcha Daikin y fichas/documentación de intervención que no se entregan.

Fuentes:
- https://rointe.com/condiciones-garantia/
- https://www.lg.com/content/dam/channel/wcms/es/postventa/pdfs-garantias/LG_Garantia_Aire_Acondicionado.pdf
- https://www.aircon.panasonic.eu/ES_es/happening/Informacion-sobre-garantias-panasonic/
- https://standbyme.daikin.es/es/register/
- https://www.daikin.eu/content/dam/document-library/catalogues/heat/Stand%20By%20me_Quick%20registration_End%20user_Focus%20topic_ECPES16-738_Spanish.pdf
- https://nergiza.com/foro/threads/caldera-junkers-estropeada-a-los-2-5-anos.12646/
- https://www.solarweb.net/forosolar/aerotermia/57081-instalacion-legalizada-fraude-total.html
- https://www.solarweb.net/forosolar/aerotermia/47353-chanchullos-print.html

## Competencia y diferenciación

| Alternativa | Qué cubre | Hueco que puede ocupar GarantíaLista |
|---|---|---|
| WarrantyCatch | Reclamos HVAC en EE. UU., deadlines, portales, recuperación | España/UE, español, fabricantes/distribuidores locales, precio menor, funcionamiento local/offline |
| Suites FSM | Órdenes, planificación, clientes, inventario, garantías | Demasiado pesadas para un taller pequeño que solo quiere documentar reclamaciones |
| Portales de fabricante | Presentación oficial de la reclamación | No preparan ni verifican el expediente antes de entrar al portal |
| Garantto | Órdenes digitales de garantía/mantenimiento para talleres, marcas y retail | Producto más amplio de posventa; GarantíaLista sería una cuña ligera para preparar evidencia sin implantar un sistema de taller |
| Garanzia | Gestión de garantías/RMA para fabricantes y distribuidores | Enfocado al fabricante/distribuidor, no al instalador pequeño que solo necesita preparar un expediente |
| WhatsApp + fotos + Excel | Gratis y familiar | Fotos dispersas, sin validación, sin expediente ni integridad exportable |

Fuentes adicionales:
- https://garantto.com/
- https://garanzia.com.br/

## Oferta inicial

- Gratis: beta local, expedientes en navegador, exportación ZIP.
- Reserva fundadora: 19 €/mes + IVA, sin cobro automático todavía.
- Promesa comercial segura: ordenar evidencia y reducir huecos, no aumentar tasa de aceptación ni recuperar dinero garantizado.
- Activación real de pago: manual, tras llamada de diagnóstico y confirmación de que el flujo encaja con al menos tres reclamaciones recientes.

## Señales que validarían la hipótesis

1. En 8–12 conversaciones, al menos 4 instaladores reconocen reclamaciones retrasadas/rechazadas por documentación.
2. Al menos 2 aceptan probarlo en sus próximas 3 reclamaciones.
3. Al menos 1 paga 19 €/mes o acepta factura de los primeros 3 meses tras el piloto.
4. El expediente generado se usa realmente ante fabricante/distribuidor o reduce tiempo de preparación medido por el propio cliente.

## Señales de abandono o pivote

- Los instaladores dicen que el distribuidor ya lo gestiona todo sin coste.
- No recuerdan pérdidas o rechazos por documentación en el último año.
- Solo les interesa si hay integración completa con portales de fabricantes.
- No están dispuestos ni a subir fotos desde obra en el momento de instalar/averiar.

## Lo que no está validado todavía

- Frecuencia real de reclamaciones rechazadas por documentación en España.
- Disposición a pagar de microempresas instaladoras.
- Requisitos específicos de los principales fabricantes/distribuidores en España.
- Si la huella SHA-256 aporta valor comercial percibido o solo complejidad.
