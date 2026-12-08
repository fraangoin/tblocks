# TBlocks

TBlocks es un entorno de soporte que permite construir tests para aplicaciones web de co-diseño de contenido contextual creado en simultáneo. Este está orientado a usuarios no expertos, por lo tanto propone arrastrables bloques de instrucciones en vez de escribir código. El entorno está desarrollado como aplicación de escritorio con Electron, con una interfaz construida en React y Tailwind CSS. Las pruebas de testeo se ejecutan mediante WebdriverIO.

Este proyecto fue desarrollado en el marco de la tesina de grado del alumno **Francisco Goin Plexevi**, denominada "*Entorno de soporte para el testeo de aplicaciones de co-diseño*".

TBlocks aporta una solución orientada a usuarios no expertos, para que puedan participar en las tareas de testeo de aplicaciones de co-diseño. Además, TBlocks cuenta con las siguientes características:

- *Una forma clara de expresar los casos de testeo*. El entorno de soporte provee a través del mecanismo de arrastrar del menú lateral y soltar en el panel principal una forma fácil de especificar los casos de testeo, evitando ambigüedad y permitiendo al usuario no experto armar casos de testeo sin necesidad de escribir código.
- *Generar un conjunto de casos de testeo para la detección de errores*. Esto es abordado mediante la posibilidad de guardar el proyecto generado, permitiendo modificarlo y re-ejecutarlo.
- *Testear eventos en diferente orden*. Para esta característica se realiza un primer acercamiento con la configuración opcional de generación automática de casos de testeo adicionales, que reordena el mismo conjunto de acciones.
- *Generar capturas de los casos fallidos de testeo*. Esto es provisto directamente por *WebdriverIO*.
- *Evitar tener un grupo de personas para co-testear en simultáneo*. Esto es posible porque se puede configurar tener dos o tres navegadores, es decir que de esta manera se evita tener varias personas testeando, y todo lo realiza el mismo usuario no experto.
- *Poder replicar escenarios de testeo fácilmente*. Esto es posible porque al guardar el proyecto creado, posteriormente se pueden volver a correr si la aplicación de co-diseño fue modificada para verificar que todo siga corriendo o comprobar que un error fue corregido.

## Requisitos previos

- Node.js 20 o superior (se recomienda la versión LTS actual).
  Probado con v20.x.x y v26.x.x.
- *Google Chrome*

## Instalación

### Versión portable (recomendada)

1. Descarga el archivo `tblocks-portable.rar` desde la [última release](https://github.com/fraangoin/tblocks/releases/latest).
2. Extrae su contenido en cualquier carpeta.
3. Ejecuta `tblocks.exe`.

### Desde el código fuente

1. Clona el repositorio:

   ```bash
   git clone https://github.com/fraangoin/tblocks.git
   cd tblocks
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Inicia la aplicación de escritorio:

   ```bash
   npm run dev
   ```

Para generar la versión portable, ejecuta como administrador:

```bash
npm run portable
```

El resultado se guarda en `dist_electron/win-unpacked/`.

## Estructura del proyecto

- `electron.js` — Proceso principal de Electron: generación y ejecución de tests, guardado y carga de proyectos.
- `wdio.conf.js` — Configuración de WebdriverIO.
- `src/App.tsx` — Componente principal de la interfaz.
- `src/components/` — Componentes de la interfaz (bloques, canvas, slots, importador de archivos, compilador, reporte, modales, etc.).
- `src/hooks/` — Hooks personalizados (gestión de proyectos).
- `src/types/` — Definiciones de tipos TypeScript.
- `src/utils/` — Utilidades y helpers (transformación del código de los tests, manejo del arrastre de bloques).
- `src/assets/` — Imágenes y otros recursos estáticos.

## Tecnologías principales

- Electron 36
- React 18
- Vite 6
- TypeScript
- Tailwind CSS
- MUI & Heroicons
- dnd-kit
- WebdriverIO 9 & Mocha
- react-hot-toast
- electron-builder

## Licencia

[![CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

© 2026 Francisco Goin Plexevi. Este proyecto está licenciado bajo [Creative Commons Attribution-NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/). Ver el archivo [LICENSE](LICENSE).
