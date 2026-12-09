/** Numbers as a sentence lists them: « 3, 5 et 12 ». */
const numberList = (numbers: number[]) => new Intl.ListFormat('fr').format(numbers.map(String));

/** Texts of the interface in French: every other language must provide the same keys. */
export const fr = {
  tagline: "Repérer les dégaines et les relais d'un mur d'escalade, puis tracer ses voies.",
  languageChoice: 'Langue',
  openFile: {
    title: 'Ouvrir le plan ou la photo du mur',
    button: 'Choisir un fichier',
    dropHint: 'ou le déposer ici',
    formats:
      'Une image (JPEG, PNG, WebP, AVIF, GIF, BMP), un PDF, ou un projet Quickdrawn (.quickdrawn). Le fichier reste sur cet ordinateur.',
    opening: 'Ouverture du fichier…',
    anotherFile: 'Ouvrir un autre fichier',
  },
  savedProjects: {
    title: 'Projets enregistrés dans ce navigateur',
    savedAt: (date: string) => `Modifié le ${date}`,
    step: (step: string) => `Étape : ${step}`,
    resume: 'Reprendre',
    remove: 'Supprimer',
    confirmRemove: 'Supprimer ce projet du navigateur ?',
    cancel: 'Annuler',
    unreadable: 'Projet illisible',
  },
  project: {
    download: 'Télécharger le projet',
    downloadTitle: "Un fichier .quickdrawn, avec l'image et tout le travail, à rouvrir dans Quickdrawn sur n'importe quel ordinateur",
    export: 'Exporter les fichiers',
    exportTitle: "Pour le site du club, une archive .zip : le plan, avec les lignes et les profils de leurs tronçons (plan.json), l'image du mur (plan.webp), et la liste des voies chargée (routes.json).",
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
    help: [
      "**Glisser un bord ou un coin** : ne garder que le mur ; **glisser l'intérieur** : déplacer le cadre.",
      "*↺* *↻* : tourner d'un quart de tour ; *Redresser* : corriger une image penchée.",
      "*Tout garder* : le cadre reprend toute l'image.",
      '**Molette** : zoomer ; **glisser hors du cadre**, ou avec **Espace** : déplacer la vue.',
      '**Ctrl+Z** / **Ctrl+Y** : annuler / rétablir.',
    ],
  },
  undo: {
    label: 'Annuler et rétablir',
    undo: 'Annuler',
    redo: 'Rétablir',
    undoTitle: 'Annuler la dernière action (Ctrl+Z)',
    redoTitle: "Rétablir ce qui vient d'être annulé (Ctrl+Y)",
  },
  help: {
    button: 'Aide',
    title: "Ce qu'on peut faire sur cet écran",
    close: 'Fermer',
  },
  steps: {
    label: 'Étapes',
    framing: 'Recadrage',
    detection: 'Détection',
    lines: 'Lignes',
    profiles: 'Profils',
    routes: 'Voies',
  },
  detection: {
    kindButtons: 'Genre des points',
    quickdraw: 'Dégaine',
    anchor: 'Relais',
    sensitivity: 'Sensibilité',
    fitToWindow: "Vue d'ensemble",
    noExamples: "Pas encore d'exemple",
    searching: 'Recherche des semblables…',
    searchingShare: (share: string) => `Recherche des semblables… ${share}`,
    searchFailed: (message: string) => `La recherche a échoué : ${message}`,
    counts: (quickdraws: number, anchors: number, doubtful: number) =>
      `${quickdraws} ${quickdraws >= 2 ? 'dégaines' : 'dégaine'}, ${anchors} relais, dont ${doubtful} douteux`,
    menu: 'Que faire de ce cadre ?',
    addPoint: { quickdraw: 'Ajouter cette dégaine', anchor: 'Ajouter ce relais' },
    addExample: 'Ajouter et chercher les semblables',
    validate: 'Valider',
    validateDoubtful: {
      quickdraw: (count: number) => `Valider les ${count} dégaines douteuses`,
      anchor: (count: number) => `Valider les ${count} relais douteux`,
    },
    makeDoubtful: 'Rendre douteux',
    remove: 'Retirer',
    putBack: 'Remettre',
    removeExample: "Retirer l'exemple",
    close: 'Fermer',
    help: [
      'Choisir *Dégaine* ou *Relais*, puis **Maj + glisser** : entourer un point.',
      "**Clic sur un cadre** : ce qu'on peut en faire.",
      '*Sensibilité* : garder plus ou moins de points.',
      '**En orange** : les points douteux, à vérifier.',
      '**Glisser** : déplacer le plan ; **molette** : zoomer ; **Ctrl+Z** / **Ctrl+Y** : annuler / rétablir.',
    ],
  },
  lines: {
    fitToWindow: "Vue d'ensemble",
    retrace: 'Retracer toutes les lignes',
    retraceTitle: 'Refaire le tracé automatique à partir des points de la détection : les corrections faites ici sont perdues (Ctrl+Z les retrouve)',
    searching: 'Lecture des points de la détection…',
    searchFailed: (message: string) => `La détection a échoué : ${message}`,
    status: (lines: number) => `${lines} ${lines >= 2 ? 'lignes' : 'ligne'}`,
    nextSuspect: (suspects: number) =>
      suspects === 0 ? 'Plus rien à corriger' : `Il reste ${suspects} ${suspects >= 2 ? 'endroits' : 'endroit'} à corriger`,
    nextSuspectTitle: "Montrer l'endroit à corriger suivant",
    suspects: {
      noAnchor: (line: number) => `Ligne ${line} : elle ne monte à aucun relais`,
      gap: (line: number) => `Ligne ${line} : un grand écart, une dégaine manquée ?`,
      shortLine: (line: number) => `Ligne ${line} : très courte`,
      doubtfulPoint: (line: number) => `Ligne ${line} : un point douteux`,
      sameNumber: (line: number) => `Deux lignes portent le numéro ${line}`,
    },
    menu: 'Que faire ici ?',
    keys: { quickdraw: 'd', anchor: 'r', waypoint: 'j' },
    add: { quickdraw: 'Ajouter une dégaine', anchor: 'Ajouter un relais', waypoint: 'Ajouter un jalon' },
    addHere: { quickdraw: 'Ajouter une dégaine ici', anchor: 'Ajouter un relais ici', waypoint: 'Ajouter un jalon ici' },
    validate: 'Valider',
    changeTo: { quickdraw: 'Changer en dégaine', anchor: 'Changer en relais', waypoint: 'Changer en jalon' },
    moveToLine: 'Rattacher à une autre ligne',
    link: "Relier à partir d'ici",
    linkingFromAnchor:
      "Depuis ce relais : cliquez le point suivant, au-dessus pour continuer la ligne en montant jusqu'au relais suivant, ou en dessous pour tracer en descendant ; un clic dans le vide en ajoute un. Échap arrête.",
    linkingDown:
      "En descendant depuis ce relais : cliquez les dégaines ou les jalons un à un, ou dans le vide pour en ajouter un ; chacun est relié sous le précédent. Un point d'une autre ligne, dégaine, jalon ou relais, y raccroche le tracé et termine. Retour arrière défait le dernier lien, Échap arrête.",
    remove: 'Supprimer',
    topRope: 'Faire une moulinette',
    keep: 'Garder',
    changeNumber: 'Changer le numéro',
    number: 'Numéro',
    setNumber: 'Valider',
    renumberOthers: 'Valider et renuméroter les autres',
    resetDisc: 'Remettre à sa place',
    alignDiscs: 'Aligner les autres disques sur celui-ci',
    removeLine: 'Supprimer la ligne',
    removeLineTitle: 'Supprimer la ligne et ses points, sauf ceux qui servent aussi à une autre ligne',
    cutHere: 'Couper la ligne ici',
    removePath: 'Supprimer ce chemin',
    dismissSuspect: (suspect: string) => `Ne plus signaler « ${suspect} »`,
    dismissOthers: {
      gap: {
        ask: (others: number) =>
          others === 1 ? "Ne plus signaler non plus l'autre grand écart ?" : `Ne plus signaler non plus les ${others} autres grands écarts ?`,
        all: (others: number): string => (others === 1 ? 'Oui, les deux' : 'Oui, tous'),
        one: 'Non, seulement celui-ci',
      },
      shortLine: {
        ask: (others: number) =>
          others === 1 ? "Ne plus signaler non plus l'autre ligne très courte ?" : `Ne plus signaler non plus les ${others} autres lignes très courtes ?`,
        all: (others: number): string => (others === 1 ? 'Oui, les deux' : 'Oui, toutes'),
        one: 'Non, seulement celle-ci',
      },
    },
    addComment: 'Ajouter un commentaire',
    editComment: 'Modifier le commentaire',
    comment: 'Commentaire',
    saveComment: 'Enregistrer',
    removeComment: 'Supprimer le commentaire',
    close: 'Fermer',
    linking: (line: number) =>
      `Ligne ${line} : cliquez le point suivant, ou dans le vide pour en ajouter un ; il est relié au précédent, jusqu'à un relais. Retour arrière défait le dernier lien, Échap arrête.`,
    choosingLineFor: {
      quickdraw: 'Cliquez la ligne où rattacher cette dégaine. Échap abandonne.',
      waypoint: 'Cliquez la ligne où rattacher ce jalon. Échap abandonne.',
    },
    help: [
      '**Clic sur un point, un disque, un trait ou dans le vide** : son menu ; sa ligne passe devant.',
      '**Glisser un point ou un disque** : le déplacer ; **Suppr** : supprimer le point choisi.',
      "*Relier à partir d'ici* : cliquer les points suivants jusqu'à un relais ; **Retour arrière** défait le dernier lien.",
      'Depuis un relais, le premier point cliqué **au-dessus** continue la ligne ; **en dessous**, on trace en descendant.',
      '**Grande voie** : *Changer en relais* sur une dégaine, ou **R** sur un trait.',
      '**Losanges** : relais ; **cadres** : dégaines ; **ronds** : jalons ; **pointillés** : branches, détours, moulinettes.',
      "**Noms** : 24, 24b, 21-1 sur les relais ; *21.2* à côté d'une longueur.",
      '*Il reste … à corriger* : montre un à un les endroits à vérifier, **en orange**.',
      '**Bulle** sur un point ou un disque : un commentaire, montré au survol. *Ajouter un commentaire*, dans le menu, en écrit un.',
      '**Glisser** : déplacer le plan ; **molette** : zoomer ; **Ctrl+Z** / **Ctrl+Y** : annuler / rétablir.',
    ],
  },
  profiles: {
    noLines: "Tracez d'abord les lignes, à l'étape « Lignes » : les profils se règlent sur leurs tronçons.",
    fitToWindow: "Vue d'ensemble",
    finding: 'Recherche des pans…',
    findFailed: (message: string) => `La recherche des pans a échoué : ${message}`,
    status: (stretches: number, panels: number, alone: number) =>
      `${stretches} ${stretches >= 2 ? 'tronçons' : 'tronçon'} sur ${panels} ${panels >= 2 ? 'pans' : 'pan'}` +
      (alone === 0 ? '' : ` (${alone} hors pan)`),
    nextToSet: (stretches: number) =>
      stretches === 0
        ? 'Tous les tronçons ont un profil'
        : `Il reste ${stretches} ${stretches >= 2 ? 'tronçons' : 'tronçon'} sans profil`,
    nextToSetTitle: 'Montrer la ligne suivante qui a des tronçons sans profil',
    editList: 'Profils du mur…',
    editListTitle: 'Ajouter, renommer ou supprimer des profils, et régler leur angle',
    menu: 'Profil',
    lineCaption: (line: number, stretches: number) => `Toute la ligne ${line} : ${stretches} ${stretches >= 2 ? 'tronçons' : 'tronçon'}`,
    alongCaption: (line: number) => `Ligne ${line} : d'ici, puis le long de la ligne en suivant la souris`,
    panelCaption: (stretches: number, set: number) =>
      `Tout le pan : ${stretches} ${stretches >= 2 ? 'tronçons' : 'tronçon'}` + (set === 0 ? '' : `, dont ${set} ${set >= 2 ? 'déjà réglés' : 'déjà réglé'}`),
    strokeHint: 'Suivez la ligne à la souris, puis cliquez (Échap : annuler)',
    panelSelected: (stretches: number) =>
      `Pan de ${stretches} ${stretches >= 2 ? 'tronçons' : 'tronçon'} : cliquez sur l'un d'eux pour choisir leur profil (Échap ou clic sur le pan : annuler)`,
    newProfile: 'Nouveau profil…',
    newProfileTitle: 'Ajouter un profil à la liste, puis le choisir ici',
    close: 'Fermer',
    profileName: (label: string, angle: number) => `${label} (${angle}°)`,
    list: {
      title: 'Profils du mur',
      label: 'Libellé',
      angle: 'Angle',
      angleHint:
        '0° : vertical ; en dessous : dalle ; au-dessus : dévers. La couleur suit l\'angle : du bleu au violet pour les dalles, de l\'orange au rouge pour les dévers. Dans la légende et les menus, les profils sont rangés par angle.',
      add: 'Ajouter un profil',
      newLabel: 'nouveau profil',
      remove: 'Supprimer',
      close: 'Fermer',
    },
    help: [
      '**Chaque tronçon** prend la couleur de son profil ; **gris en pointillés** : pas encore de profil.',
      '**Clic sur un disque ou un relais** : le profil de toute la ligne (**1**, **2**…).',
      '**Clic sur un point ou un tronçon** : le profil suit la souris le long de la ligne ; **clic** pour finir, **Échap** pour annuler.',
      '**Clic sur un pan**, puis sur un de ses tronçons : le même profil pour tout le pan.',
      'Les profils sont **facultatifs**. *Profils du mur…* : les ajouter, les renommer, régler leur angle.',
      '**Bulle** sur un point ou un disque : un commentaire, montré au survol.',
      '**Glisser** : déplacer le plan ; **molette** : zoomer ; **Ctrl+Z** / **Ctrl+Y** : annuler / rétablir.',
    ],
  },
  routes: {
    noLines: "Tracez d'abord les lignes, à l'étape « Lignes » : les voies se rattachent à leurs disques.",
    load: 'Charger la liste des voies…',
    loadTitle: "Choisir le fichier JSON des voies ; le choisir de nouveau après l'avoir modifié",
    template: 'Modèle de fichier',
    templateTitle:
      "Télécharger un fichier des voies à remplir, d'après les lignes tracées : une voie par longueur, à compléter puis à charger. Le nom du mur, la palette, les cotations et les consignes des lignes viennent de la liste déjà chargée.",
    templateExamples: {
      routeName: 'Nom de la voie',
      setter: 'Prénom',
      instruction: 'Consigne',
      lineInstruction: 'Consigne de toute la ligne',
      colourNames: {
        red: 'rouge',
        orange: 'orange',
        yellow: 'jaune',
        green: 'vert',
        blue: 'bleu',
        purple: 'violet',
        pink: 'rose',
        white: 'blanc',
        grey: 'gris',
        black: 'noir',
      },
    },
    fitToWindow: "Vue d'ensemble",
    noFile: 'Aucune liste de voies : chargez-la pour voir les voies sur le plan.',
    loaded: (fileName: string, routes: number) => `${fileName} : ${routes} ${routes >= 2 ? 'voies' : 'voie'}`,
    alerts: (errors: number, warnings: number) =>
      errors + warnings === 0
        ? 'Aucune alerte'
        : [errors === 0 ? '' : `${errors} ${errors >= 2 ? 'erreurs' : 'erreur'}`, warnings === 0 ? '' : `${warnings} ${warnings >= 2 ? 'avertissements' : 'avertissement'}`]
            .filter((part) => part !== '')
            .join(', '),
    alertsTitle: 'Montrer la liste des alertes',
    ungraded: '?',
    colourNames: (names: string[]) => names.join(' et '),
    routeName: (colour: string, grade: string) => `${colour} ${grade}`,
    menu: 'Voies de la ligne',
    lineCaption: (line: number, routes: number) => (routes === 0 ? `Ligne ${line} : aucune voie` : `Ligne ${line} : ${routes} ${routes >= 2 ? 'voies' : 'voie'}`),
    lineGrade: (grade: string) => `Cotation de la ligne : ${grade}`,
    lineInstructions: (instructions: string[]) => `Consigne de la ligne : ${instructions.join(' ; ')}`,
    pitchCaption: (pitch: string) => `Longueur ${pitch}`,
    setter: (name: string) => `Ouvreur : ${name}`,
    setIn: (month: string) => `Ouverte en ${month}`,
    close: 'Fermer',
    alertList: {
      title: 'Alertes',
      errors: "Erreurs, à corriger avant l'export",
      warnings: 'Avertissements',
      showTitle: "Montrer l'endroit sur le plan",
      sameNumber: (line: number, lines: number) =>
        `${lines} lignes portent le numéro ${line} : leurs voies vont toutes sur l'une d'elles ; changez les numéros à l'étape « Lignes ».`,
      noPitch: (fileLine: number, route: string, pitch: string) =>
        `Ligne ${fileLine} du fichier : la voie ${route} est sur la longueur « ${pitch} », absente du plan.`,
      colourToChoose: (fileLine: number) => `Ligne ${fileLine} du fichier : couleur à choisir, dans la palette (colors) ou écrite en code (#d22027).`,
      unknownColour: (fileLine: number, colour: string) =>
        `Ligne ${fileLine} du fichier : couleur « ${colour} » inconnue, ni dans la palette (colors), ni écrite en code (#d22027).`,
      exampleText: (fileLine: number, text: string) =>
        `Ligne ${fileLine} du fichier : « ${text} », entre crochets, est un exemple du modèle de fichier : remplacez-le, ou retirez-le.`,
      unnamedColour: (hex: string) => `La couleur ${hex} n'a pas de nom : ajoutez-la à la palette (colors) de la liste des voies.`,
      sameColour: (pitch: string, colour: string, fileLines: number[]) =>
        `Longueur ${pitch} : ${fileLines.length} voies ${colour} (lignes ${fileLines.join(', ')} du fichier) ; une seule voie d'une couleur par longueur.`,
      pitchChanged: (fileLine: number, route: string, pitch: string, nameNow: string | null) =>
        `Ligne ${fileLine} du fichier : la voie ${route} est sur la longueur « ${pitch} », mais ce nom ne désigne plus la même longueur qu'au chargement de la liste : ` +
        (nameNow === null ? "celle d'alors n'existe plus" : `celle d'alors s'appelle maintenant « ${nameNow} »`) +
        '. Vérifiez le fichier, puis chargez-le de nouveau.',
      lineWithoutRoute: (line: number) => `Ligne ${line} : aucune voie.`,
      pitchWithoutRoute: (pitch: string) => `Longueur ${pitch} : aucune voie.`,
      overlap: (lines: number[]) =>
        `${lines.length >= 2 ? `Lignes ${lines.join(' et ')}` : `Ligne ${lines[0]}`} : des traits ou des disques se chevauchent ; déplacez un point ou un disque à l'étape « Lignes ».`,
      close: 'Fermer',
    },
    file: {
      failed: (fileName: string) => `${fileName} n'a pas été chargé :`,
      at: (line: number) => `ligne ${line} : `,
      atColumn: (line: number, column: number) => `ligne ${line}, colonne ${column} : `,
      trailingComma: "virgule en trop après le dernier élément d'une liste […] ou d'un groupe {…}.",
      unexpected: (character: string) =>
        `« ${character} » inattendu. Les textes s'écrivent entre guillemets droits "…", et une virgule sépare deux éléments.`,
      textNotClosed: 'un texte n\'est pas fermé : il manque le guillemet " de la fin.',
      controlInText:
        "un texte contient un caractère invisible, souvent une tabulation venue d'un copier-coller : remplacez-le par une espace.",
      end: 'le fichier s\'arrête trop tôt : un crochet ] ou une accolade } n\'est pas fermé.',
      notRoutes: 'ce fichier n\'est pas une liste de voies : il doit commencer par "format": "quickdrawn-routes".',
      newerVersion: (version: number) =>
        `cette liste de voies est écrite en version ${version} du format, plus récente que ce Quickdrawn : mettez Quickdrawn à jour.`,
      missing: (what: string) => `${what} manque. `,
      wrong: (what: string) => `erreur dans ${what}. `,
      unknownField: (field: string, group: string | null, known: string[]) =>
        `« ${field} » n'est pas un champ ${group === null ? 'du fichier' : `de ${group}`} : vérifiez son orthographe. Champs possibles : ${known.join(', ')}.`,
      unreadable: (message: string) => `le navigateur n'arrive pas à lire ce fichier (${message}).`,
      fileField: (field: string) => `« ${field} »`,
      colour: (name: string) => `le code de la couleur « ${name} »`,
      line: (key: string) => `la ligne « ${key} » de « lines »`,
      route: (rank: number) => `la voie n° ${rank}`,
      routeField: (rank: number, field: string) => `« ${field} » de la voie n° ${rank}`,
      expected: {
        format: 'Il doit être "quickdrawn-routes".',
        version: 'Elle doit être le nombre 1, sans guillemets.',
        wall: 'Un texte entre guillemets.',
        colors: 'La palette : un groupe {…} de noms et de codes, "rouge": "#d22027".',
        lines: 'Un groupe {…}, avec un numéro de ligne entre guillemets pour chaque ligne.',
        pitches: 'La liste […] des voies, longueur par longueur.',
        colour: 'Un code comme "#d22027" ou "#d22", et un nom, non vide, qui ne soit pas déjà dans la palette (majuscules et accents mis à part).',
        line: 'Un numéro de ligne entre guillemets, puis {"grade": "6b", "instructions": ["…"]}, l\'un et l\'autre facultatifs.',
        route: 'Chaque voie est un groupe {…}.',
        routeFields: {
          pitch: 'Le nom d\'une longueur, tel que l\'étape « Voies » l\'affiche : "pitch": "21.2", ou le numéro d\'une ligne d\'une seule longueur : "pitch": "24".',
          color: 'Un nom de la palette, un code, ou deux couleurs : "color": ["noir", "blanc"].',
          grade: 'Un texte entre guillemets : "grade": "6a+".',
          name: 'Un texte entre guillemets.',
          setter: 'Un texte entre guillemets.',
          date: 'Année et mois : "date": "2026-08".',
          instructions: 'Une liste de textes, même pour un seul : "instructions": ["Sans colo"].',
        },
      },
    },
    help: [
      "*Charger la liste des voies* : le fichier JSON des voies ; le recharger après l'avoir modifié.",
      '*Modèle de fichier* : un fichier à remplir, une voie par longueur ; remplacer les exemples entre crochets.',
      'Chaque voie est un **trait à sa couleur** ; le **disque** porte les couleurs des voies qui partent du pied.',
      '**Clic sur une voie ou un disque** : les voies de la ligne, longueur par longueur.',
      "**Noms** : 24 (ligne d'une longueur, sur son disque), 24b et 21-1 (relais), *21.2* (longueur).",
      "**Alertes** : les erreurs bloquent l'export ; un clic montre l'endroit.",
      "**Bulle** sur un point ou un disque : un commentaire, montré au survol. Il s'écrit à l'étape « Lignes ».",
      '**Glisser** : déplacer le plan ; **molette** : zoomer ; **Ctrl+Z** / **Ctrl+Y** : annuler / rétablir.',
    ],
  },
  failures: {
    unknownFormat: "Ce fichier n'est ni une image, ni un PDF, ni un projet Quickdrawn.",
    unsupportedFormat: (format: string) =>
      `Le format ${format} n'est pas encore pris en charge : enregistrez l'image en JPEG ou en PNG.`,
    unreadableImage: "Le navigateur n'arrive pas à lire cette image.",
    unreadablePdf: 'Ce PDF est illisible, ou protégé par un mot de passe.',
    unreadablePdfImage: "Cette image du PDF est illisible : choisissez plutôt « La page entière ».",
    damagedProject: (place: string | null) =>
      place === null
        ? "Ce projet Quickdrawn est abîmé : il ne peut pas être ouvert."
        : `Ce projet Quickdrawn est abîmé (valeur fausse : ${place}) : il ne peut pas être ouvert.`,
    newerProject: "Ce projet vient d'une version plus récente de Quickdrawn : mettez Quickdrawn à jour pour l'ouvrir.",
    keepFailed: (message: string) =>
      `Ce projet ne peut pas être enregistré dans le navigateur (${message}) : téléchargez-le pour garder votre travail.`,
    saveFailed: (message: string) => `L'enregistrement dans le navigateur a échoué : ${message}`,
    listFailed: (message: string) => `Les projets enregistrés dans ce navigateur ne peuvent pas être lus : ${message}`,
    unexpected: (message: string) => `Erreur inattendue : ${message}`,
    imageTooLarge: (width: number, height: number, longestSide: number) =>
      `L'export n'est pas possible : l'image recadrée mesure ${width} × ${height} pixels, et une image WebP ne dépasse pas ${longestSide} pixels de côté. Resserrez le cadre à l'étape « Recadrage », ou ouvrez une image plus petite.`,
    exportBlocked: (problems: string[], isOutsideImage: boolean) =>
      `L'export n'est pas possible : ${problems.join(' ; ')}. À corriger à l'étape « Lignes »${isOutsideImage ? ", ou, pour ce qui sort de l'image, en élargissant le cadre à l'étape « Recadrage »" : ''}.`,
    linesOutdated: "Le cadre ou la détection ont changé depuis le tracé des lignes : ouvrez l'étape « Lignes » pour les mettre à jour, puis exportez.",
    linesOutdatedHere:
      "Les lignes ne suivent pas le cadre ou la détection actuels : leur mise à jour n'est pas finie, ou elle a été annulée. Pour la refaire, rétablissez-la, ou quittez l'étape « Lignes » et revenez-y.",
    routeErrors: (count: number) =>
      `L'export n'est pas possible : la liste des voies a ${count === 1 ? 'une erreur' : `${count} erreurs`}. ${count === 1 ? 'Elle est' : 'Elles sont'} dans les alertes de l'étape « Voies ».`,
  },
  exportBlocks: {
    noLines: "aucune ligne n'est tracée",
    noAnchor: (lines: number[]) => (lines.length === 1 ? `la ligne ${lines[0]} n'a pas de relais` : `les lignes ${numberList(lines)} n'ont pas de relais`),
    proposedAnchor: (lines: number[]) =>
      lines.length === 1
        ? `la ligne ${lines[0]} finit sur un relais proposé, pas encore validé`
        : `les lignes ${numberList(lines)} finissent sur des relais proposés, pas encore validés`,
    sameNumber: (numbers: number[]) =>
      numbers.length === 1 ? `plusieurs lignes ont le numéro ${numbers[0]}` : `plusieurs lignes ont le même numéro : ${numberList(numbers)}`,
    outsideImage: (lines: number[]) =>
      lines.length === 1
        ? `la ligne ${lines[0]} sort de l'image (son disque ou un de ses points)`
        : `les lignes ${numberList(lines)} sortent de l'image (leur disque ou un de leurs points)`,
  },
};

export type Texts = typeof fr;
