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
      'Une image (JPEG, PNG, WebP, AVIF, GIF, BMP), un PDF, ou un projet QuickDrawn (.quickdrawn). Le fichier reste sur cet ordinateur.',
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
    downloadTitle: "Un fichier .quickdrawn, avec l'image et tout le travail, à rouvrir dans QuickDrawn sur n'importe quel ordinateur",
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
      '**Glisser un bord ou un coin du cadre** : ne garder que le mur.',
      "**Glisser l'intérieur du cadre** : le déplacer.",
      "*↺* et *↻* : tourner l'image d'un quart de tour. *Redresser* : corriger une image un peu penchée ; *Ne pas redresser* annule ce réglage.",
      "*Tout garder* : le cadre reprend toute l'image.",
      '**Molette** : zoomer. **Glisser hors du cadre**, avec le **bouton du milieu** ou en tenant **Espace** : déplacer la vue.',
      '**Ctrl+Z** et **Ctrl+Y** : annuler et rétablir.',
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
      'Choisir *Relais* ou *Dégaine*, puis **Maj + glisser** : entourer un point de ce genre.',
      "**Clic sur un cadre** : ce qu'on peut en faire.",
      '*Sensibilité* : garder plus ou moins de points trouvés, pour le genre choisi.',
      '**En orange** : les points gardés de justesse, à vérifier.',
      '**Glisser** : déplacer le plan ; **molette** : zoomer.',
      '**Ctrl+Z** et **Ctrl+Y** : annuler et rétablir.',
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
    addHere: { quickdraw: 'Ajouter une dégaine ici', waypoint: 'Ajouter un jalon ici' },
    validate: 'Valider',
    changeTo: { quickdraw: 'Changer en dégaine', anchor: 'Changer en relais', waypoint: 'Changer en jalon' },
    moveToLine: 'Rattacher à une autre ligne',
    link: "Relier à partir d'ici",
    linkingDown:
      "Depuis ce relais : cliquez les dégaines ou les jalons en descendant, ou dans le vide pour en ajouter un ; chacun est relié sous le précédent. Une dégaine ou un jalon d'une autre ligne y raccroche le tracé et termine. Retour arrière défait le dernier lien, Échap arrête.",
    remove: 'Supprimer',
    topRope: 'Faire une moulinette',
    keep: 'Garder',
    changeNumber: 'Changer le numéro',
    number: 'Numéro',
    setNumber: 'Valider',
    renumberOthers: 'Valider et renuméroter les autres',
    resetDisc: 'Remettre à sa place',
    alignDiscs: 'Aligner les autres disques sur celui-ci',
    mergeWith: 'Fusionner avec une autre ligne',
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
      merge: (line: number) => `Cliquez la ligne à fusionner avec la ligne ${line}. Échap abandonne.`,
    },
    help: [
      "**Clic sur un point, un disque, un trait ou dans le vide** : ce qu'on peut y faire. Sa ligne passe devant les autres, qui pâlissent ; **Échap** ou un clic dans le vide les remet comme avant.",
      '**Glisser un point ou un disque** : le déplacer. **Suppr** : supprimer le point choisi.',
      "*Relier à partir d'ici* : depuis une dégaine ou un jalon, cliquer ensuite les points un à un **en montant** jusqu'au relais ; depuis un relais, les dégaines et les jalons **en descendant**. Un clic dans le vide en ajoute un ; **Retour arrière** défait le dernier lien.",
      "*Il reste … à corriger* : montre tour à tour les endroits à vérifier, **en orange**. Un grand écart ou une ligne très courte jugés justes : *Ne plus signaler*, qui propose d'écarter aussi les autres du même genre.",
      '*Retracer toutes les lignes* : refait le tracé automatique ; **les corrections faites ici sont perdues** (Ctrl+Z les retrouve).',
      "**Les losanges sont les relais, les cadres les dégaines, les ronds pleins les jalons** : un jalon fait passer le trait des voies là où il n'y a pas de dégaine (une ligne qui tourne, une moulinette qui ne monte pas droit).",
      "Les traits en pointillé sont les branches, les détours et les moulinettes. Le relais d'une branche porte son nom (24b) : le fichier des voies le donne aux voies qui y finissent.",
      "**Une bulle** en haut à droite d'un point ou d'un disque : il a un commentaire, que montre le survol. *Ajouter un commentaire*, dans son menu, en écrit un.",
      '**Glisser ailleurs** : déplacer le plan ; **molette** : zoomer. **Ctrl+Z** et **Ctrl+Y** : annuler et rétablir.',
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
      "**Chaque tronçon** d'une ligne, d'un point au suivant (dégaine, relais ou jalon), prend **la couleur de son profil** ; un **trait gris en pointillés** n'a pas encore de profil. Le **fil fin** qui part du disque n'est pas un tronçon : le disque ne fait que montrer le numéro de la ligne.",
      "**Clic sur un disque ou un relais** : choisir le profil de toute la ligne (**1**, **2**…).",
      "**Clic sur un point ou un tronçon** : le profil choisi part de là et suit la souris le long de la ligne, vers le haut ou vers le bas ; **clic** ou **Entrée** pour finir, **Échap** pour annuler.",
      "**Clic sur un pan**, hors des lignes : ses tronçons sont choisis ; **clic sur l'un d'eux** : choisir leur profil à tous ; nouveau clic sur le pan : les laisser.",
      '*Il reste … tronçons sans profil* : montre tour à tour les lignes qui en ont encore.',
      "**Une bulle** en haut à droite d'un point ou d'un disque : il a un commentaire, que montre le survol. Il s'écrit à l'étape « Lignes ».",
      "Au départ, le mur n'a aucun profil, et **les profils sont facultatifs** : sans eux, les voies s'affichent et l'export se fait. *Nouveau profil…*, dans le menu, en ajoute un et le propose aussitôt. *Profils du mur…* : les renommer, les supprimer, régler leur angle ; **la couleur suit l'angle**.",
      '**Glisser** : déplacer le plan ; **molette** : zoomer. **Ctrl+Z** et **Ctrl+Y** : annuler et rétablir.',
    ],
  },
  routes: {
    noLines: "Tracez d'abord les lignes, à l'étape « Lignes » : les voies se rattachent à leurs disques.",
    load: 'Charger la liste des voies…',
    loadTitle: "Choisir le fichier JSON des voies ; le choisir de nouveau après l'avoir modifié",
    template: 'Modèle de fichier',
    templateTitle:
      "Télécharger un fichier des voies à remplir, d'après les lignes tracées : une voie par chemin, à compléter puis à charger. Le nom du mur, la palette et les consignes des lignes viennent de la liste déjà chargée.",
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
    lineInstructions: (instructions: string[]) => `Consigne de la ligne : ${instructions.join(' ; ')}`,
    setter: (name: string) => `Ouvreur : ${name}`,
    setIn: (month: string) => `Ouverte en ${month}`,
    endsOn: (anchor: string) => `Jusqu'au relais ${anchor}`,
    close: 'Fermer',
    alertList: {
      title: 'Alertes',
      errors: "Erreurs, à corriger avant l'export",
      warnings: 'Avertissements',
      showTitle: "Montrer l'endroit sur le plan",
      sameNumber: (line: number, lines: number) =>
        `${lines} lignes portent le numéro ${line} : leurs voies vont toutes sur l'une d'elles ; changez les numéros à l'étape « Lignes ».`,
      noLine: (fileLine: number, route: string, line: number) => `Ligne ${fileLine} du fichier : la voie ${route} est sur la ligne ${line}, absente du plan.`,
      colourToChoose: (fileLine: number) => `Ligne ${fileLine} du fichier : couleur à choisir, dans la palette (colors) ou écrite en code (#d22027).`,
      unknownColour: (fileLine: number, colour: string) =>
        `Ligne ${fileLine} du fichier : couleur « ${colour} » inconnue, ni dans la palette (colors), ni écrite en code (#d22027).`,
      exampleText: (fileLine: number, text: string) =>
        `Ligne ${fileLine} du fichier : « ${text} », entre crochets, est un exemple du modèle de fichier : remplacez-le, ou retirez-le.`,
      unnamedColour: (hex: string) => `La couleur ${hex} n'a pas de nom : ajoutez-la à la palette (colors) de la liste des voies.`,
      sameColour: (line: number, colour: string, fileLines: number[]) =>
        `Ligne ${line} : ${fileLines.length} voies ${colour} (lignes ${fileLines.join(', ')} du fichier) ; une seule voie d'une couleur par ligne.`,
      anchorChanged: (fileLine: number, route: string, anchor: string, nameNow: string | null) =>
        `Ligne ${fileLine} du fichier : la voie ${route} finit au relais « ${anchor} », mais ce nom ne désigne plus le même relais qu'au chargement de la liste : ` +
        (nameNow === null ? "celui d'alors n'est plus au bout d'aucun chemin" : `celui d'alors s'appelle maintenant « ${nameNow} »`) +
        '. Vérifiez le fichier, puis chargez-le de nouveau.',
      noPath: (fileLine: number, route: string, line: number, anchor: string) =>
        `Ligne ${fileLine} du fichier : la voie ${route} finit au relais « ${anchor} », qu'aucun chemin de la ligne ${line} n'atteint ; elle est dessinée jusqu'au relais de sa ligne.`,
      severalPaths: (fileLine: number, route: string, line: number, anchor: string) =>
        `Ligne ${fileLine} du fichier : la voie ${route} finit au relais ${anchor}, où vont plusieurs chemins de la ligne ${line} ; n'en gardez qu'un à l'étape « Lignes ».`,
      lineWithoutRoute: (line: number) => `Ligne ${line} : aucune voie.`,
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
        `cette liste de voies est écrite en version ${version} du format, plus récente que ce QuickDrawn : mettez QuickDrawn à jour.`,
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
        routes: 'La liste […] des voies.',
        colour: 'Un code comme "#d22027" ou "#d22", et un nom, non vide, qui ne soit pas déjà dans la palette (majuscules et accents mis à part).',
        line: 'Un numéro de ligne entre guillemets, puis {"instructions": ["…"]}.',
        route: 'Chaque voie est un groupe {…}.',
        routeFields: {
          line: 'Le numéro de la ligne, un nombre entier sans guillemets : "line": 24.',
          anchor: 'Le nom d\'un relais, tel que l\'étape « Lignes » l\'affiche : "anchor": "24b".',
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
      "**Charger la liste des voies** : le fichier JSON des voies du mur (son format est décrit dans la documentation). Le chargement vérifie le fichier : pour changer une voie, modifier le fichier, puis le charger de nouveau.",
      "**Modèle de fichier** : un fichier des voies à remplir, d'après les lignes tracées. Chaque chemin d'une ligne qui a son disque a une voie dont la couleur reste à choisir, avec le nom de son relais quand ce n'est pas celui de sa ligne ; les voies d'une ligne vont de gauche à droite. La première voie montre tous les champs, et sa ligne une consigne, avec des exemples entre crochets à remplacer : tant qu'il en reste, ce sont des erreurs. Copier une voie pour en ajouter une sur la même ligne : chaque voie finit par une virgule, sauf la dernière de la liste. Le nom du mur, la palette et les consignes des lignes viennent de la liste déjà chargée ; pour un mur nouveau, une palette d'exemple, à corriger.",
      "Chaque voie est un **trait à sa couleur**, côte à côte avec les autres, tronçon par tronçon, comme sur le site. Les voies d'une ligne sont **dans l'ordre du fichier**, de gauche à droite, et le **disque** est entouré de leurs couleurs dans le même ordre, en partant du haut.",
      "**Clic sur une voie** ou sur un disque : les voies de la ligne, avec tout ce que la liste en dit (ouvreur, date, consignes, et le relais où finit la voie quand ce n'est pas celui de sa ligne) ; la voie choisie passe devant les autres.",
      "**Les losanges sont les relais.** Une voie finit au relais de sa ligne, ou à celui que le fichier lui donne (\"anchor\": \"24b\") : **le relais d'une branche porte son nom sur le plan**, le numéro de sa ligne suivi d'une lettre.",
      "**Une bulle** en haut à droite d'un point ou d'un disque : il a un commentaire, que montre le survol. Il s'écrit à l'étape « Lignes ».",
      "**Alertes** : les erreurs sont à corriger avant l'export (voie sur une ligne absente, couleur inconnue, deux voies d'une couleur sur une ligne…) ; un clic sur une alerte montre l'endroit sur le plan. Sans alerte, le bouton est grisé.",
      '**Glisser** : déplacer le plan ; **molette** : zoomer. **Ctrl+Z** et **Ctrl+Y** : annuler et rétablir.',
    ],
  },
  failures: {
    unknownFormat: "Ce fichier n'est ni une image, ni un PDF, ni un projet QuickDrawn.",
    unsupportedFormat: (format: string) =>
      `Le format ${format} n'est pas encore pris en charge : enregistrez l'image en JPEG ou en PNG.`,
    unreadableImage: "Le navigateur n'arrive pas à lire cette image.",
    unreadablePdf: 'Ce PDF est illisible, ou protégé par un mot de passe.',
    unreadablePdfImage: "Cette image du PDF est illisible : choisissez plutôt « La page entière ».",
    damagedProject: (place: string | null) =>
      place === null
        ? "Ce projet QuickDrawn est abîmé : il ne peut pas être ouvert."
        : `Ce projet QuickDrawn est abîmé (valeur fausse : ${place}) : il ne peut pas être ouvert.`,
    newerProject: "Ce projet vient d'une version plus récente de QuickDrawn : mettez QuickDrawn à jour pour l'ouvrir.",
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
