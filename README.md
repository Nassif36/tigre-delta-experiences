# Tigre Delta Experiences

Sitio estático en HTML, CSS y JavaScript, sin frameworks ni servidor de aplicaciones. Usa versiones optimizadas de las fotos y los dos logos proporcionados; los archivos originales se conservan en la carpeta.

## Arquitectura y diseño

Las plantillas de `scripts/templates/` y los contenidos de `data/` generan el HTML público. No edites directamente los `index.html` generados. `css/styles.css` reúne el diseño adaptable y `js/` contiene los módulos de navegación, traducción, catálogo y consultas.

La identidad combina azul río, verdes naturales, arena y superficies blancas, con tipografía editorial y fotografías propias. El recorrido de la portada es: navegación, imagen principal y llamada a explorar, introducción al Delta, tarjetas editoriales, experiencias destacadas, presentación del proyecto, preguntas frecuentes y cierre.

## Vista local

Desde esta carpeta, ejecuta:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Abre `http://127.0.0.1:4173/`. Es necesario usar un servidor HTTP para cargar los módulos y archivos JSON; abrir `index.html` directamente como archivo no es suficiente.

## Contenido y publicaciones

- `data/operators.json`: datos internos para las reservas. Completa el nombre y contacto del responsable; cada registro necesita un `id` único.
- `data/tours.json`: experiencias. Cada una debe tener un `id` y `slug` únicos, una categoría válida y un `operatorId` que coincida con un registro de contacto. Completa los datos confirmados y sus traducciones; deja los datos desconocidos vacíos o en `null`.
- `data/categories.json`: categorías utilizadas para organizar las experiencias.
- `data/translations.json`: textos de la interfaz y metadatos en inglés, español, portugués, alemán y francés.
- `scripts/templates/about-us.html.in` y `data/translations.json`: información del negocio en la página About Us.

Las tres experiencias incluidas fueron proporcionadas por el propietario; los datos que faltan figuran como pendientes. Cambia `published` a `true` únicamente cuando una experiencia esté confirmada. Una experiencia puede mostrarse mientras los datos de contacto sigan sin publicar: en ese caso se indica que WhatsApp aún no está disponible y no se muestra un enlace de reserva. No se mostrará si sus datos básicos son inválidos o si el responsable de reserva no existe. Solo aparecen precios numéricos con una moneda ISO de tres letras confirmada. No se generan reseñas ni disponibilidad ficticias.

Para tarifas por persona, usa `price`, `currency` y `priceUnit: "person"`. Una tarifa grupal puede indicarse como `groupPrice: { "minGuests": 5, "price": 75 }`, en la misma moneda y por persona. Para un precio a acordar sin importe numérico, usa `price: null` y `priceNote` traducido.

Si una experiencia tiene `capacity`, el formulario de consulta limita la cantidad de personas a ese máximo. Las tres experiencias actuales admiten hasta 14 personas cada una.

El responsable de las consultas generales es el registro `operator-01` en `data/operators.json`; debe estar publicado y tener un número válido en `contact.whatsapp`. Introduce el número internacional con código de país como texto; puede llevar `+`, espacios o guiones. No se mostrará un perfil público. Las consultas pueden enviarse sin seleccionar una experiencia; cuando se elige una, el mensaje incluye su nombre. No realizan pagos ni reservas automáticas.

En una experiencia personalizada, `customInquiry: true` adapta el botón y el mensaje de WhatsApp para que el visitante pueda contar qué desea hacer.

En `languages`, usa `en`, `es`, `pt`, `de` y `fr` para indicar únicamente los idiomas confirmados del guía; también se aceptan sus nombres en inglés o nativo. La interfaz está disponible en esos cinco idiomas. Para textos como duración y descripción, proporciona un objeto con sus valores traducidos; los campos de experiencias que aún no tengan traducción alemana o francesa mostrarán el texto inglés.

Las imágenes de una experiencia pueden ser rutas locales como `assets/images/foto.webp` o registros con `src`, `alt` traducido, `width`, `height` y una lista opcional `srcset` de objetos `{ \"src\": \"...\", \"width\": 480 }`. Se admiten imágenes HTTPS externas.

Cada ficha tiene una URL estable, por ejemplo `/es/experience/one-hour-delta-boat-tour/`. Los enlaces antiguos `experience/?slug=...` siguen llevando a la ficha cuando se permite JavaScript; sin él se ofrece un listado de enlaces.

## Generar y verificar el sitio público

El dominio es **https://tigredeltaexperiences.com/**. El generador lo lee de `CNAME`; la vista local no necesita cambiarlo. Con Node.js 18 o posterior, instala las dependencias de desarrollo una vez y regenera tras editar el catálogo, las traducciones, las plantillas o los módulos de renderizado:

```powershell
npm ci
npm run seo
npm test
```

Publica los HTML generados junto con `robots.txt`, `sitemap.xml`, `llms.txt`, los módulos y los recursos. El archivo `llms.txt` ofrece a los asistentes de IA un resumen factual y enlaces a las páginas y experiencias publicadas; se regenera con el catálogo y no sustituye al sitemap ni garantiza citas o posicionamiento. El sitio no necesita Node en producción. La raíz conserva el inglés; `/es/`, `/pt/`, `/de/` y `/fr/` sirven HTML traducido sin depender del navegador. La URL determina el idioma; el selector y los enlaces del pie llevan a la misma página en el idioma elegido. Cada página indexable declara su propia canónica y las versiones equivalentes con `hreflang`. El sitemap incluye únicamente páginas públicas y fichas publicadas. Una ficha retirada se elimina al regenerar: publica también las eliminaciones.

Después de publicar, verifica la propiedad de dominio en [Google Search Console](https://search.google.com/search-console/) y envía `https://tigredeltaexperiences.com/sitemap.xml`. Inspecciona la portada en español y una ficha para confirmar que Google recibe el HTML, puede indexarlo y reconoce la canónica. Revisa impresiones, clics y consultas por página a medida que se acumulen datos. No se necesitan credenciales ni etiquetas de verificación ficticias en el repositorio.

Las páginas específicas de kayak, experiencias isleñas y paseos privados no se publicaron porque esas actividades no están confirmadas. Pueden añadirse cuando exista una oferta real.

## Comprobaciones

Con Node.js instalado, ejecuta:

```powershell
node --test
```
