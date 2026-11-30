# Minirack Lab

Simulador de racks de 10″: monta un rack con piezas reales y mira consumo, temperatura del aire, ventiladores y ruido.

- **Datos**: `src/data/` — cada equipo lleva sus fuentes (ficha o medición publicada). Lo que no está verificado no entra.
- **Modelo**: `src/sim/model.ts` — funciones puras con tests (`npm test`). Los supuestos están en `MODEL` y se muestran en la página.
- **3D**: `src/scene/` (React Three Fiber). **Interfaz**: `src/ui/`. **Estado**: `src/store.ts` (zustand, se guarda en el navegador).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # genera dist/
```

## Publicar en GitHub Pages

1. Crea un repositorio **público** en GitHub y sube este proyecto a la rama `main`.
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml` (tests, build y despliegue).

El build usa rutas relativas (`base: './'`), así que funciona en `https://<usuario>.github.io/<repo>/` sin tocar nada.

## Añadir un equipo

Añade una entrada en `src/data/catalog.ts` con medidas, consumo, ruido y al menos una fuente con URL. Si una cifra no tiene fuente, déjala en `null` o márcala como `parcial` / `cota`: la interfaz ya sabe enseñarlo.
