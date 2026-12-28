# Correcciones Run, app de móvil

La app va entera dentro del móvil y funciona sin internet. La web está en `web/src`; `npm run web` la prepara en `www`.

## Android
Ya compilada: `Correcciones-Run.apk`. Para recompilarla en Ubuntu: `npm ci && npm run android`.
`android/clave` es tu firma: guárdala y no la subas a ningún sitio. Sin ella no podrás actualizar la app encima de la instalada.
Google Play pide otro formato (.aab), una cuenta de desarrollador y compilar con un SDK más nuevo.

## iPhone
Apple solo deja compilar en un Mac con Xcode.

**Con un Mac:** `npm ci && npm run ios && npx cap open ios`. En Xcode, *Signing & Capabilities*, elige tu Apple ID, conecta el iPhone y pulsa Play. Con cuenta gratuita caduca a los 7 días; para App Store hace falta la cuenta de pago.

**Sin Mac:** sube esta carpeta a un repositorio privado de GitHub y lanza *Actions > iPhone > Run workflow*. Sale un `.ipa` sin firmar que se instala con tu Apple ID usando Sideloadly o AltStore.
