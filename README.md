# Minirack Lab

Simulador de racks de 10″: monta un rack con piezas reales, enchúfalo y mira consumo, temperatura del aire, ventiladores, ruido y coste.

- **Montaje en dos niveles**: bandejas en las U y equipos lado a lado sobre cada bandeja; el NAS apoya en la base.
- **Regleta y cables**: un equipo sin enchufar no arranca y sale como aviso.
- **Componentes**: RAM y discos por equipo, con sus ranuras y límites.
- **Telemetría**: series de los últimos 60 s y cuatro niveles de carga.
- **Precios y retos**: coste del montaje y cinco retos con presupuesto y estrellas.

## Dónde está cada cosa

- `src/data/` — catálogo (equipos, componentes, racks, retos). Cada dato lleva su fuente; cada precio, tienda y enlace. `PRICE_DATE` en `catalog.ts` es el día en que se miraron: al actualizar precios, cambia también esa fecha.
- `src/sim/model.ts` — funciones puras con tests (`npm test`). Los supuestos están en `MODEL` y se enseñan en la página.
- `src/scene/` — 3D con React Three Fiber; geometría y texturas por código, sin fotos ni logotipos.
- `src/ui/` — paneles. `src/store.ts` — estado (zustand, se guarda en el navegador).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # genera dist/
```

## Publicar en GitHub Pages

En el repo: **Settings → Pages → Source: GitHub Actions**. Cada push a `main` ejecuta `.github/workflows/deploy.yml` (tests, build y despliegue). El build usa rutas relativas, así que funciona en `https://<usuario>.github.io/<repo>/`.

## Añadir un equipo

Una entrada en `src/data/catalog.ts` con medidas, consumo, ruido, precio y al menos una fuente con URL. Si una cifra no tiene fuente, déjala en `null` o márcala como `parcial` / `cota`: la interfaz ya sabe enseñarlo. Para verlo en 3D con forma propia, añade su componente en `src/scene/Devices.tsx`; si no, se dibuja como mini PC genérico.
