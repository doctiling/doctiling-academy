import { site } from "./content";

/**
 * Academy's own legal pages. They describe what THIS site does (server/db.ts, server/session.ts, src/analytics.ts,
 * the YouTube and Google embeds): if any of that changes, change the text and LEGAL_UPDATED (src/legalVersion.ts) in
 * the same commit.
 * The company-wide policy (controller, procedure and deadlines) lives in the product site and is linked, not copied.
 */
export { LEGAL_UPDATED } from "./legalVersion";
/** Set to true only after a lawyer has reviewed the texts: it removes the «borrador» note. */
export const LEGAL_REVIEWED = false;

const product = (path: string) => new URL(path, site.productUrl).toString();
export const DATA_POLICY_URL = product("/es/data-processing");
export const PRIVACY_EMAIL = "privacidad@doctiling.app";
export const SUPPORT_EMAIL = "support@doctiling.app";

export interface LegalSection { id: string; title: string; body: string[]; list?: string[] }
export interface LegalDoc { path: "/terminos" | "/privacidad"; title: string; description: string; sections: LegalSection[] }

export const terms: LegalDoc = {
  path: "/terminos",
  title: "Términos y condiciones",
  description: "Las reglas para usar Doctiling Academy: cuenta, exámenes, certificados y contenido.",
  sections: [
    { id: "quien", title: "Quiénes somos", body: [
      "Doctiling Academy es un sitio gratuito de formación en IA aplicada a documentos. Lo opera VELYNE S.A.S. («Doctiling»), en Colombia.",
      "Estos términos cubren solo Academy. El producto Doctiling tiene los suyos en doctiling.app.",
    ] },
    { id: "uso", title: "Uso del sitio", body: [
      "Puedes leer las lecciones y ver los videos sin cuenta y sin pagar. Al usar el sitio aceptas estos términos.",
      "No puedes usarlo para actividades ilegales, intentar acceder a datos de otras personas, saltarte sus controles ni afectar su funcionamiento.",
    ] },
    { id: "cuenta", title: "Tu cuenta", body: [
      "Para guardar tu avance más allá de las primeras lecciones, presentar exámenes y recibir certificados, entras con tu cuenta de Google. Debes ser mayor de 18 años para crear una cuenta.",
      "Puedes borrar tu cuenta cuando quieras desde el menú con tu inicial. Al hacerlo se eliminan también tu avance, tus exámenes y tus certificados.",
    ] },
    { id: "certificados", title: "Exámenes y certificados", body: [
      "El certificado indica que completaste una ruta y aprobaste su examen. No es un título académico ni una acreditación oficial.",
      "Presenta el examen tú mismo y no publiques sus preguntas. Podemos anular un certificado obtenido con fraude o suplantación.",
    ] },
    { id: "contenido", title: "Contenido", body: [
      "Los textos, videos, diagramas y la marca pertenecen a Doctiling o a quienes nos autorizan a usarlos. Puedes consultarlos y compartir sus enlaces; para copiarlos, revenderlos o republicarlos necesitas nuestro permiso.",
      "Los recursos externos que enlazamos tienen sus propios términos y no los controlamos.",
    ] },
    { id: "alcance", title: "Alcance de la información", body: [
      "El contenido es educativo. No reemplaza la asesoría legal, de seguridad ni profesional para tu caso. La IA cambia rápido: verifica lo importante antes de aplicarlo.",
      "Ofrecemos el sitio «tal cual», en la medida en que la ley lo permite, sin prometer que esté siempre disponible o libre de errores. Nada de esto limita los derechos que la ley te da como consumidor.",
    ] },
    { id: "cambios", title: "Cambios y ley aplicable", body: [
      "Podemos actualizar estos términos; la fecha de arriba indica la última versión. Se rigen por las leyes de la República de Colombia.",
      `¿Dudas? Escríbenos a ${SUPPORT_EMAIL}.`,
    ] },
  ],
};

export const privacy: LegalDoc = {
  path: "/privacidad",
  title: "Privacidad y cookies",
  description: "Qué datos guarda Doctiling Academy, para qué, con quién se comparten y cómo borrarlos.",
  sections: [
    { id: "sin-cuenta", title: "Si no inicias sesión", body: [
      "No te pedimos ningún dato. Tu avance se guarda solo en tu navegador.",
      "Contamos visitas y qué partes de las lecciones se usan, de forma agregada: no guardamos en esos conteos tu nombre, tu correo ni tu dirección IP, y no usamos cookies para medir.",
    ] },
    { id: "con-cuenta", title: "Si inicias sesión", body: [
      "Entras con Google. De esa cuenta recibimos un identificador, tu nombre y tu correo; nunca tu contraseña. Guardamos:",
    ], list: [
      "Tu identificador, nombre y correo, para reconocer tu cuenta.",
      "La versión de los términos y de esta política que aceptaste, y cuándo, como prueba de tu autorización.",
      "Las lecciones que completas y la fecha, para mostrar tu avance.",
      "Tus intentos de examen, con respuestas y resultado, para calificarlos y aplicar la espera entre intentos.",
      "Tus certificados: nombre, ruta, fecha y código.",
    ] },
    { id: "certificados", title: "Tus certificados son públicos", body: [
      "Cualquier persona con el enlace de un certificado puede ver el nombre, la ruta y la fecha: así se verifica. Pedimos a los buscadores que no lo indexen. Si borras tu cuenta, el certificado deja de existir.",
    ] },
    { id: "cookies", title: "Cookies y almacenamiento", body: [
      "Academy pone una sola cookie propia, y no usa cookies de publicidad:",
    ], list: [
      "academy_session: mantiene tu sesión iniciada. Solo se crea al entrar, dura hasta 30 días y se borra al cerrar sesión.",
      "academy.progress.v1: no es una cookie. Es el espacio de tu navegador donde queda tu avance cuando no tienes sesión.",
    ] },
    { id: "terceros", title: "Servicios de terceros", body: [
      "Estos servicios reciben datos técnicos, como tu dirección IP, cuando tu navegador se conecta a ellos, y aplican sus propias políticas:",
    ], list: [
      "YouTube (Google): las miniaturas se cargan al abrir una lección. El reproductor se carga cuando das clic en un video o abres una vista previa, en su modo de privacidad mejorada.",
      "Google: su botón de acceso se carga cuando abres la ventana para iniciar sesión.",
      "Vercel: aloja el sitio y cuenta las visitas.",
      "Turso: aloja la base de datos con tu cuenta, avance, exámenes y certificados.",
    ] },
    { id: "derechos", title: "Tus derechos y cómo borrar tus datos", body: [
      "Conservamos los datos de tu cuenta mientras exista. Para borrarla, abre el menú con tu inicial y elige «Borrar mi cuenta y progreso».",
      `Según la Ley 1581 de 2012 puedes conocer, actualizar, rectificar y pedir que se supriman tus datos, solicitar prueba de tu autorización y revocarla. Escribe a ${PRIVACY_EMAIL}. Si no quedas conforme, puedes acudir a la Superintendencia de Industria y Comercio.`,
    ] },
    { id: "responsable", title: "Responsable", body: [
      "El responsable de tus datos es VELYNE S.A.S., en Colombia. No vendemos tus datos. Las cuentas son para mayores de 18 años; si detectamos una de un menor, la cerramos y borramos sus datos.",
    ] },
  ],
};

export const legalDocs = [terms, privacy];
export const getLegal = (path: string) => legalDocs.find((d) => d.path === path);
