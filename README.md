# GarantíaLista

Micro-SaaS en validación para instaladores de aerotermia, HVAC y equipos técnicos.

La beta local convierte fotos, número de serie, factura/albarán y descripción de avería en un expediente ZIP ordenado con:

- `expediente.html` imprimible/compartible.
- `datos.json` estructurado.
- fotos comprimidas o PDF adjunto.
- `manifest-sha256.txt` para comprobar integridad.

## Principio de producto

No decide si una garantía está cubierta ni sustituye el procedimiento del fabricante. Ordena evidencia, muestra huecos críticos y reduce reconstrucción manual de reclamaciones.

## Ejecutar localmente

Sin dependencias externas. Requiere Python 3.10+.

```sh
python3 app.py --port 8010
```

Abrir:

- Landing: <http://127.0.0.1:8010/>
- Beta local: <http://127.0.0.1:8010/app>
- Healthcheck: <http://127.0.0.1:8010/api/health>

## Tests

```sh
python3 -m unittest discover -s tests -v
```

## Datos y privacidad

- Los expedientes y fotos se guardan en `localStorage` del navegador.
- La exportación ZIP se genera en el navegador.
- El servidor solo guarda los leads enviados explícitamente desde la landing en `data/garantialista.sqlite3`.
- `/api/admin/leads` exige `ADMIN_TOKEN` por variable de entorno.

## Estado real

Construido desde cero en esta sesión. No usar como producto final sin completar:

1. aviso legal y privacidad del operador real;
2. hosting autorizado y HTTPS;
3. revisión del procedimiento de fabricantes objetivo;
4. cierre manual del primer cliente y facturación;
5. pruebas con usuarios reales.
