/** Texts of the interface in French: every other language must provide the same keys. */
export const fr = {
  tagline: "Repérer les dégaines et les relais d'un mur d'escalade, puis tracer ses voies.",
  languageChoice: 'Langue',
  openFile: {
    title: 'Ouvrir le plan ou la photo du mur',
    button: 'Choisir un fichier',
    dropHint: 'ou le déposer ici',
    formats: 'Une image (JPEG, PNG, WebP, AVIF, GIF, BMP) ou un PDF. Le fichier reste sur cet ordinateur.',
    opening: 'Ouverture du fichier…',
    anotherFile: 'Ouvrir un autre fichier',
  },
  pdf: {
    choosePage: (fileName: string) => `${fileName} : choisissez l'image du mur`,
    readingPages: (done: number, total: number) => `Lecture des pages : ${done} sur ${total}`,
    page: (pageNumber: number) => `Page ${pageNumber}`,
    embeddedImage: (width: number, height: number) => `Son image (${width} × ${height} px)`,
    wholePage: 'La page entière',
    extracting: "Préparation de l'image…",
    unreadablePage: 'Cette page est illisible.',
  },
  wallImage: {
    fromFile: (fileName: string) => fileName,
    fromPdfPage: (fileName: string, pageNumber: number) => `${fileName}, page ${pageNumber}`,
    size: (width: number, height: number) => `${width} × ${height} px`,
  },
  framing: {
    turnLeft: "Tourner d'un quart de tour vers la gauche",
    turnRight: "Tourner d'un quart de tour vers la droite",
    straighten: 'Redresser',
    noStraightening: 'Ne pas redresser',
    keepAll: 'Tout garder',
    fitToWindow: "Voir toute l'image",
    cropSize: (width: number, height: number) => `Cadre : ${width} × ${height} px`,
    help: 'Glissez les bords ou les coins du cadre pour ne garder que le mur, ou son intérieur pour le déplacer. Molette : zoom. Pour déplacer la vue, glissez hors du cadre, avec le bouton du milieu, ou en tenant Espace.',
  },
  failures: {
    unknownFormat: "Ce fichier n'est ni une image ni un PDF.",
    unsupportedFormat: (format: string) =>
      `Le format ${format} n'est pas encore pris en charge : enregistrez l'image en JPEG ou en PNG.`,
    unreadableImage: "Le navigateur n'arrive pas à lire cette image.",
    unreadablePdf: 'Ce PDF est illisible, ou protégé par un mot de passe.',
    unreadablePdfImage: "Cette image du PDF est illisible : choisissez plutôt « La page entière ».",
    unexpected: (message: string) => `Erreur inattendue : ${message}`,
  },
};

export type Texts = typeof fr;
