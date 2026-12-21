# FRANCIS Y LOS CHUCHOS

Juego de acción top-down estilo Hotline Miami (HTML/CSS/JS puro, sin build).

- `index.html`, `style.css`, `game.js`, `levels.js`, `dog_logo.png`: el juego.
- `tools/`: generadores/validadores de niveles (no se publican).
- Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que sube el juego a Neocities en `/juegos/francis-y-los-chuchos/`
  (requiere el secret `NEOCITIES_API_TOKEN` en Settings → Secrets and variables → Actions).
