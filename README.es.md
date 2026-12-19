# Mousdle Showcase

Juego diario de adivinanzas con cinco modos, progreso guardado en el navegador y API local de clasificaciones. **React · TypeScript · Vite**.

Muestra de código independiente derivada de Mousdle. Los personajes, mundos, ilustraciones vectoriales, cartas y secuencias de tonos se han creado para esta muestra. La aplicación productiva se mantiene por separado: aquí no hay datos productivos, configuración de Cloudflare ni integración de despliegue.

[English](README.md) · [Arquitectura](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Decisiones y límites](docs/DECISIONS.md) · [Procedencia de recursos](docs/ASSET_PROVENANCE.md)

## Arranque

Node 24, indicado en `.nvmrc`.

```bash
npm ci
npm run dev
```

Abrir **http://127.0.0.1:5173**. La interfaz y `/api/rankings` funcionan en ese mismo servidor local. No requiere cuentas, claves, CLI de Cloudflare ni servicios externos. El catálogo de la portada permite conocer los personajes ficticios y escuchar las cuatro pistas originales.

```bash
npm run check       # aislamiento, pruebas de comportamiento y build
npm run preview     # interfaz compilada y API local en http://127.0.0.1:4173
```

El build genera `dist/` localmente. Los comandos no despliegan la muestra. Un servidor de archivos estáticos por sí solo no proporciona la API: utilizar los comandos de desarrollo o vista previa indicados.

## Recorridos

| Modo | Mecánica |
| --- | --- |
| Classic | Comparar atributos y seguir la pista del año |
| Emoji | Identificar un personaje mediante símbolos progresivos |
| Silhouette | Reconocer un retrato abstracto |
| Melody | Escuchar fragmentos cada vez más largos de tonos originales |
| Card | Reconocer una ilustración propia a partir de un recorte |

La selección utiliza la fecha local del navegador. El estado se guarda con claves `mousdle-showcase-`, separadas de las del producto original. La API conserva el mejor resultado de cada jugador, modo y día y agrega periodos semanales y mensuales.

## Documentación

La documentación técnica principal está en inglés: [arquitectura](docs/ARCHITECTURE.md), [API](docs/API.md), [decisiones y límites](docs/DECISIONS.md), [desarrollo y validación](docs/LOCAL_DEVELOPMENT.md) y [procedencia de recursos](docs/ASSET_PROVENANCE.md).

El ranking usa memoria efímera y se vacía al reiniciar el servidor. El progreso del navegador es independiente. No hay autenticación ni sistema antitrampas: el identificador de jugador y los puntos proceden del cliente. No se presenta la muestra como una clasificación competitiva de confianza.

## Derechos y condiciones de uso

Derechos reservados según [LICENSE](LICENSE), con permiso limitado para descargar, inspeccionar, compilar, ejecutar y adaptar el proyecto localmente para su evaluación técnica. El uso en un producto o servicio y la redistribución fuera de los derechos previstos por GitHub requieren autorización previa.

Esta política se aplica al código propio, al generador y a los recursos ficticios originales de la muestra. Los componentes de terceros conservan sus licencias y avisos; consultar [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). La [procedencia de los recursos](docs/ASSET_PROVENANCE.md) queda documentada por separado.
