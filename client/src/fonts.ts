// Fontes do site hospedadas no próprio artefato (arquivos .woff2 em
// client/src/assets/fonts, baixados do Google Fonts na construção —
// Manrope e Bricolage Grotesque, pesos variáveis, subsets latin/latin-ext).
// São carregadas de forma assíncrona pela FontFace API, sem bloquear a
// abertura: o texto aparece na hora com a fonte do sistema e troca quando
// a fonte chega (display: swap). Antes as fontes vinham de uma folha de
// estilo externa do Google Fonts, que bloqueava a primeira pintura e
// deixava o site em tela branca em conexões lentas.
import manropeLatin from "./assets/fonts/manrope-latin.woff2";
import manropeLatinExt from "./assets/fonts/manrope-latin-ext.woff2";
import bricolageLatin from "./assets/fonts/bricolage-latin.woff2";
import bricolageLatinExt from "./assets/fonts/bricolage-latin-ext.woff2";

const LATIN =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const LATIN_EXT =
  "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF";

const FACES: { family: string; weight: string; url: string; range: string }[] = [
  { family: "Manrope", weight: "400 800", url: manropeLatin, range: LATIN },
  { family: "Manrope", weight: "400 800", url: manropeLatinExt, range: LATIN_EXT },
  { family: "Bricolage Grotesque", weight: "500 800", url: bricolageLatin, range: LATIN },
  { family: "Bricolage Grotesque", weight: "500 800", url: bricolageLatinExt, range: LATIN_EXT },
];

export function loadSiteFonts(): void {
  if (typeof FontFace === "undefined" || !document.fonts) return;
  // FontFaceSet.add existe nos navegadores, mas a tipagem desta base não o
  // declara — acesso estreito e protegido em vez de alargar o tipo global.
  const fontSet = document.fonts as unknown as {
    add?: (face: FontFace) => void;
  };
  if (typeof fontSet.add !== "function") return;
  const addFace = fontSet.add.bind(document.fonts);
  for (const f of FACES) {
    try {
      const face = new FontFace(f.family, `url(${f.url})`, {
        weight: f.weight,
        style: "normal",
        display: "swap",
        unicodeRange: f.range,
      });
      void face
        .load()
        .then((loaded) => addFace(loaded))
        .catch(() => undefined);
    } catch {
      // fonte local indisponível: o texto segue na fonte do sistema
    }
  }
}
