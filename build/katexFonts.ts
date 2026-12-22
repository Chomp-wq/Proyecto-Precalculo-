import type { Plugin } from 'vite';

/**
 * KaTeX declara cada tipografía en woff2, woff y ttf. El WebView (Chrome 90 o posterior) solo usa woff2, así que las
 * otras dos copias (≈ 0.8 MB) solo engordan el APK y cada actualización: se quitan de su hoja de estilos.
 */
export function onlyWoff2(css: string): string {
  return css.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\(["']?(?:woff|truetype)["']?\)/g, '');
}

export function katexFonts(): Plugin {
  return {
    name: 'dominio-katex-fonts',
    enforce: 'pre',
    transform(code, id) {
      return /katex[^?]*\.css/.test(id) ? { code: onlyWoff2(code), map: null } : null;
    },
  };
}
