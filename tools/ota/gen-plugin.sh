#!/bin/sh
# Genera, desde las plantillas de tools/ota/, lo que es igual en las dos apps salvo el paquete y la ruta:
#   - LiveUpdatePlugin.java (Android)
#   - liveUpdate.ts (lógica web)
# Ejecutar después de editar una plantilla.
cd "$(dirname "$0")/../.." || exit 1
sed -e 's/__PKG__/app.dominio.calculo/' -e 's/__APP__/dominio/' tools/ota/LiveUpdatePlugin.java.tpl > android/app/src/main/java/app/dominio/calculo/LiveUpdatePlugin.java
sed -e 's/__PKG__/app.dominio.mathroyale/' -e 's/__APP__/mathroyale/' tools/ota/LiveUpdatePlugin.java.tpl > juego/android/app/src/main/java/app/dominio/mathroyale/LiveUpdatePlugin.java

gen_ts() { # destino nombre app apk imports
  python3 - "$@" <<'PY'
import sys
dest, name, app, apk, imports = sys.argv[1:6]
s = open('tools/ota/liveUpdate.ts.tpl').read()
s = s.replace('__NAME__', name).replace('__APP__', app).replace('__APK_URL__', apk).replace('__IMPORTS__', imports.replace('\\n', '\n'))
open(dest, 'w').write(s)
PY
}
gen_ts src/platform/liveUpdate.ts "Dominio" dominio "https://github.com/Chomp-wq/Proyecto-Precalculo-/releases/latest" \
  "import { APP_VERSION as BUILD_VERSION } from '@/config/release';\nimport { storage } from '@/platform/storage';"
gen_ts juego/src/app/liveUpdate.ts "Math Royale" mathroyale "https://github.com/Chomp-wq/Proyecto-Precalculo-/releases" \
  "import { version as BUILD_VERSION } from '../../package.json';\nimport { storage } from './kv';"
