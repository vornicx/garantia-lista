# Cierre y cobro manual del primer cliente

Objetivo realista: convertir un piloto en cliente de pago sin Stripe ni automatización.

## Oferta concreta del piloto

- Duración: 2 semanas o 3 expedientes reales, lo que ocurra antes.
- Precio durante validación: 0 €.
- Compromiso del cliente: usarlo en reclamaciones/instalaciones reales y responder una llamada de 15 minutos al final.
- Entregable nuestro: configuración inicial, checklist orientativo de su fabricante principal y soporte directo.
- Decisión final: 19 €/mes + IVA, sin permanencia, o no seguir.

No prometer resultados ni aceptación del fabricante.

## Criterios para ofrecer pago

Ofrecer pago solo si al menos una es cierta:

1. ha generado y usado un expediente real;
2. dice que ahorró tiempo frente a su proceso actual;
3. encontró un hueco antes de enviar la reclamación;
4. quiere seguir usándolo después del piloto.

## Mensaje de cierre

Hola, [nombre]:

Con lo visto en el piloto, ¿quieres seguir usando GarantíaLista? La opción fundadora queda en 19 €/mes + IVA, sin permanencia, con soporte directo mientras construimos la versión cloud.

No hay cobro automático todavía: te preparo factura por el primer periodo acordado y, si en cualquier momento no aporta, lo cancelas sin más.

Si te encaja, empezamos con [X meses] y mantengo la configuración/checklist que hemos ajustado para [fabricante/flujo].

## Facturación mínima

Antes de cobrar hace falta que Vadim decida/prepared:

- identidad fiscal del emisor;
- numeración de factura;
- IBAN o método de cobro;
- IVA aplicable;
- si el servicio se describe como suscripción de software, consultoría de implantación o servicio mixto inicial.

Plantilla de concepto:

> Suscripción inicial GarantíaLista — plan fundador, soporte y configuración personalizada, periodo [fecha–fecha].

## Registro manual de pipeline

Crear una fila por contacto en `pipeline.csv`:

- fecha primer contacto;
- canal;
- respuesta;
- dolor recordado;
- piloto ofrecido;
- expedientes reales generados;
- importe recuperado/evitado si el cliente lo mide;
- decisión;
- MRR.

No registrar datos personales innecesarios ni copiar documentación de reclamaciones reales fuera del control del cliente.
