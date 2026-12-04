# 🛹 Skaxiker

Juego de trucos de skate en el que **el móvil es la tabla**. Gíralo en la mano y el giroscopio detecta qué truco has hecho y a qué velocidad. Cuanto más rápido, más puntos. Si encadenas trucos, el combo multiplica la puntuación, y si lo recoges boca abajo te caes.

| Plataforma | Cómo jugar |
|---|---|
| Android | Descarga el APK: **[skaxiker.apk](https://github.com/0807unai/skaxiker/releases/latest/download/skaxiker.apk)** |
| iPhone / cualquier móvil | Abre la web en Safari o Chrome: **https://0807unai.github.io/skaxiker/** |

---

## 📲 Instalar en Android

1. Desde el móvil, abre el enlace de **skaxiker.apk** de arriba (o entra en la pestaña **Releases** del repositorio y descarga `skaxiker.apk` de la versión más reciente).
2. Ábrelo. Android avisará de que la app viene de "orígenes desconocidos": pulsa **Ajustes → Permitir de esta fuente** y vuelve atrás.
3. Pulsa **Instalar**. Ya tienes *Skaxiker* en el menú de apps.

> **Al actualizar:** si Android dice "La app no se ha instalado" o "Conflicto con un paquete existente", desinstala antes la versión anterior. Cada versión se firma con una clave de depuración nueva (ver [Limitaciones](#-limitaciones-conocidas)). Al desinstalar se borran los récords.

## 🍏 Jugar en iPhone

1. Abre **https://0807unai.github.io/skaxiker/** en **Safari**.
2. Pulsa un modo de juego y acepta el permiso de **"Movimiento y orientación"**.
3. (Opcional) Compartir → **Añadir a pantalla de inicio** para tenerlo como una app.
4. Bloquea la rotación de pantalla desde el Centro de control.

## 🎮 Cómo se juega

Sujeta el móvil con la **pantalla hacia arriba**, como si fuera la tabla. Durante la cuenta atrás (3, 2, 1) el juego calibra qué posición es "boca arriba".

| Movimiento del móvil | Truco | Puntos base |
|---|---|---|
| Media vuelta sobre el eje largo | Half Flip | 100 |
| Vuelta completa sobre el eje largo | Kickflip | 200 |
| 2 vueltas sobre el eje largo | Double Kickflip | 400 |
| Media vuelta en plano (como una peonza) | Shove-it | 50 |
| Vuelta completa en plano | 360 Shove-it | 100 |
| Kickflip + Shove-it | Varial Kickflip | 400 |
| Kickflip + 360 Shove-it | Tre Flip | 400 |
| Vuelta de punta a punta (eje corto) | Impossible | 300 |

- **Velocidad:** los puntos base se multiplican de ×1 a ×3 según lo rápido que gires (×2 con dos vueltas por segundo).
- **Combo:** si empiezas otro truco antes de que se vacíe la barra (3 s), el multiplicador sube: ×2, ×3, ×4…
- **Caída:** si el móvil acaba **boca abajo**, el truco no puntúa y pierdes el combo.
- **Modos:** *Contrarreloj* (60 segundos) y *Juego libre* (sin tiempo, pulsa *Terminar*). Cada modo guarda su récord en el móvil.

🛹 **Monopatín 3D:** en el centro de la pantalla, un monopatín 3D copia en tiempo real los giros del móvil, así que ves el truco mientras lo haces. Al dejar el móvil quieto vuelve a su posición.

🔊 **Sonidos:** golpe de tabla + "ding" al aterrizar, *power-up* de combo (sube de tono con cada truco encadenado), portazo al caerte, aviso cuando se acaba el combo, cuenta atrás y fanfarria si hay récord nuevo. El móvil vibra al caerte.

> ⚠️ Juega encima de una cama o un cojín. Ni el juego ni su autor se hacen responsables de pantallas rotas. 😅

---

## 📁 Estructura del proyecto

```
skaxiker/
├── www/                    ← El juego (lo único que ve el jugador)
│   ├── index.html          ← Pantallas: menú, partida y resultado
│   ├── style.css           ← Estilos
│   ├── game.js             ← Lee el giroscopio, controla la partida y pinta la pantalla
│   ├── board3d.js          ← Monopatín 3D (Three.js) que gira con el giroscopio durante la partida
│   ├── tricks.js           ← Lógica pura: detectar giros, nombrar trucos, calcular puntos
│   ├── sound.js            ← Reproduce los sonidos (y los sintetiza si un archivo no carga)
│   ├── sounds/             ← Efectos de audio CC0 de Kenney (ver Créditos)
│   ├── img/                ← Fondo, botones graffiti, logo e iconos de la web
│   ├── fonts/              ← Fuente graffiti Luckiest Guy (Apache 2.0)
│   └── vendor/             ← Three.js minificado (MIT)
├── assets/
│   ├── fuente/             ← Cómo se generó el logo (ver "Logo")
│   ├── board.png           ← Render 3D del monopatín (Three.js)
│   ├── logo.svg            ← Logo (monopatín 3D + spray + texto)
│   └── logo.png            ← Logo 1024 px: de aquí salen el icono del APK y la pantalla de carga
├── test/
│   └── tricks.test.js      ← Pruebas automáticas de tricks.js
├── .github/workflows/
│   ├── android.yml         ← Compila el APK y lo publica en Releases
│   └── web.yml             ← Publica www/ en GitHub Pages
├── capacitor.config.json   ← Configuración de Capacitor (web → app Android)
├── package.json            ← Dependencias y comandos (npm test, npm run serve)
└── README.md               ← Este documento
```

La carpeta `android/` **no está en el repositorio**: GitHub la genera en cada compilación con `npx cap add android`.

## ⚙️ Cómo funciona

**Tecnología:** el juego es una página web (HTML + CSS + JavaScript) sin frameworks. [Capacitor](https://capacitorjs.com/) la empaqueta como app de Android. El mismo código funciona en el navegador del iPhone.

**Detección de trucos** (`www/tricks.js`):
1. El evento `devicemotion` da la velocidad de giro (º/s) en los 3 ejes unas 60 veces por segundo.
2. Cuando la velocidad total pasa de **250 º/s**, empieza un truco.
3. Mientras dura, se suman los grados girados en cada eje (velocidad × tiempo).
4. Cuando el móvil está casi quieto (< 90 º/s) durante 0,15 s, el truco termina.
5. Los grados de cada eje se redondean a medias vueltas (180º) y se traducen al nombre del truco.
6. Con la gravedad (`accelerationIncludingGravity.z`) se comprueba si la pantalla ha quedado **hacia abajo**. En ese caso es una caída.

Todos los umbrales están en el objeto `CONFIG` de `www/tricks.js`; si el juego es demasiado sensible o demasiado duro, se ajustan ahí.

**Compilación automática** (`.github/workflows/android.yml`): en cada `push` a `main`, GitHub instala Node y Java, pasa las pruebas, genera el proyecto Android, compila el APK y crea una Release nueva `v1.0.N` con `skaxiker.apk`.

## 🛠️ Desarrollo

Requisitos: [Git](https://git-scm.com/) y [Node.js](https://nodejs.org/) 22 o superior.

```powershell
git clone https://github.com/0807unai/skaxiker.git
cd skaxiker
npm install
npm test          # pruebas de la lógica de trucos
npm run serve     # abre http://localhost:8080 en el navegador
```

Para probarlo en el móvil **sin compilar el APK**: haz `git push` y, en un minuto, la web de GitHub Pages estará actualizada.

**Publicar una versión nueva:** haz cambios, `git commit` y `git push`. En la pestaña **Actions** se ve el progreso (unos 5 minutos) y al acabar el APK nuevo aparece en **Releases**.

<details>
<summary>Compilar el APK en tu propio PC (opcional)</summary>

Necesitas [Android Studio](https://developer.android.com/studio) (incluye Java y el SDK de Android).

```powershell
npm install
npx cap add android      # solo la primera vez
npx cap sync android     # cada vez que cambies www/
npx cap open android     # abre Android Studio → Build → Build APK(s)
```
</details>

## 🚧 Limitaciones conocidas

- **Firma del APK:** se firma con una clave de depuración que cambia en cada compilación, por eso hay que desinstalar antes de actualizar. Solución futura: guardar una clave fija en los *Secrets* del repositorio.
- **Trucos combinados:** los grados se suman por eje en el sistema de coordenadas del móvil. Es exacto en giros de un solo eje y aproximado en combinados (Tre Flip, Varial). Si se detectan mal, la mejora es integrar con cuaterniones.
- **iPhone:** la web necesita HTTPS (GitHub Pages ya lo usa) y el permiso de movimiento. Safari no deja bloquear la rotación desde la web: hazlo desde el Centro de control.
- **Sonidos en iPhone:** algunos sonidos son `.ogg`, un formato que los iPhone antiguos no reproducen. En ese caso suena automáticamente la versión sintetizada.

## 🎵 Créditos de sonido

Todos los efectos de `www/sounds/` son de [Kenney](https://www.kenney.nl) con licencia [CC0](https://creativecommons.org/publicdomain/zero/1.0/) (dominio público, sin derechos de autor):

| Archivo | Uso | Original | Pack |
|---|---|---|---|
| `tabla.ogg` | Golpe de tabla al aterrizar | `bookPlace1.ogg` | [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) |
| `truco.ogg` | "Ding" de truco | `confirmation_001.ogg` | [Interface Sounds](https://opengameart.org/content/interface-sounds) |
| `combo.mp3` | Combo | `powerUp2.mp3` | [63 Digital sound effects](https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc) |
| `caida.ogg` | Caída | `doorClose_4.ogg` | [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) |

Para cambiar un sonido, sustituye el archivo de `www/sounds/` por otro con el mismo nombre (o cambia la ruta en `FILES`, al principio de `www/sound.js`).

## 🔤 Fuente

Los textos usan [Luckiest Guy](https://fonts.google.com/specimen/Luckiest+Guy), de Astigmatic, con licencia [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0). Va incluida en `www/fonts/` para que el juego funcione sin conexión.

## 🛹 Logo

El logo (`assets/logo.png`) se genera en dos pasos. Sale en el menú, como favicon de la web y como icono y pantalla de carga del APK.

1. **Monopatín 3D:** el modelo está en `www/board3d.js` (el mismo que se ve al jugar): lija, canto de 7 capas de madera, concave, kicks, ejes metálicos y ruedas de poliuretano. `assets/fuente/board.html` lo renderiza con fondo transparente:
   ```powershell
   npx http-server . -p 8092    # desde la raíz del repo
   # en otra terminal:
   & "C:Program FilesGoogleChromeApplicationchrome.exe" --headless=new --enable-unsafe-swiftshader --default-background-color=00000000 --virtual-time-budget=8000 --window-size=2000,1100 --screenshot="$PWDassetsoard.png" "http://localhost:8092/assets/fuente/board.html?w=2000&h=1100&rx=0.12&ry=-0.5&rz=0.22&cz=10.5"
   ```
2. **Composición:** `node assets/fuente/make-logo.mjs assets/logo.svg` añade los fuegos artificiales, el spray, el texto con volumen y la pincelada. Luego el SVG se pasa a PNG de 1024 px con Chrome en modo `--headless --screenshot`.
