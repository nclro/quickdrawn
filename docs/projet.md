# Le projet en détail

Ce qui est résumé dans le `README` : l'état du projet, le rangement des dossiers, d'où vient
QuickDrawn et ce qu'on en attend. Les besoins détaillés, les étapes et les choix techniques sont dans
**`BESOINS.md`**.

## Où en est le projet

Démarré le 04/12/2026. Le travail fait pour le site du club est copié ici comme point de départ.

| Étape de `BESOINS.md` | État |
|---|---|
| 1. Ouverture du fichier | faite le 04/12/2026 pour les images (JPEG, PNG, WebP, AVIF, GIF, BMP) et les PDF : une vignette par page, et pour chaque page son image en pleine résolution, JPEG 2000 et JBIG2 compris (le logo, les petites images et les masques sont écartés) ou la page entière dessinée à 300 dpi. Restent : le HEIC et le TIFF (un message demande de convertir l'image), l'ouverture d'un projet `.quickdrawn` ou d'un `plan.json` |
| 2. Recadrage | fait le 04/12/2026 : quarts de tour, redressement de ±10° au curseur, cadre réglé en glissant ses bords, ses coins ou son intérieur, et limité à ce que l'image redressée remplit, zoom à la molette ; l'image d'origine n'est pas modifiée. Le cadre et la rotation seront enregistrés avec le projet (étape 8) |
| 3. Réglage de la détection | fait le 04/12/2026 : des onglets « Recadrage · Détection » passent d'une étape à l'autre. On choisit Relais ou Dégaine (Relais au départ), puis on entoure un relais ou une dégaine avec Maj + glisser (glisser seul déplace le plan) : un menu propose de l'ajouter seul, ou de l'ajouter et de chercher les semblables (un exemple). Un clic sur un point ou un exemple du genre choisi ouvre un menu de ce qu'on peut en faire : valider un point douteux, ou tous les points douteux de son genre d'un coup, rendre douteux un point sûr, retirer, remettre un point retiré (affiché en gris barré), retirer un exemple. La recherche tourne en arrière-plan, signalée par une barre qui glisse en haut de l'image ; elle garde ses comparaisons, si bien qu'un exemple ajouté ne demande que la sienne (environ une seconde) et qu'un exemple retiré ne demande presque rien, tant que l'échelle de travail ne change pas (voir plus bas). Le curseur de sensibilité, un par genre (il règle celui du genre choisi, à la souris ou à la molette), trie aussitôt les points trouvés. Compteurs en direct, points douteux en orange. Reste « reprendre les réglages d'un autre projet », qui attend l'enregistrement des projets (étape 8) |
| 4 à 8 | à faire |

Annuler et rétablir : fait le 04/12/2026 pour le recadrage et la détection, avec un historique par
étape (Ctrl+Z, Ctrl+Y ou Ctrl+Maj+Z, et les boutons « Annuler » et « Rétablir ») ; les étapes
suivantes auront chacune le leur.

À la racine :

| Fichier | Contenu |
|---|---|
| `README.md`, `README.fr.md` | la présentation courte, en anglais et en français : les deux disent la même chose |
| `BESOINS.md` | ce que doit faire QuickDrawn : vocabulaire, étapes, choix techniques |
| `index.html` | la page que le navigateur ouvre ; elle charge le code de `src/` |
| `package.json`, `package-lock.json` | les outils utilisés (Vite, Svelte, TypeScript), leurs versions exactes et les commandes `npm run …` |
| `vite.config.ts`, `tsconfig.json` | les réglages de Vite et de TypeScript (mode strict) ; Vite sert aussi les décodeurs que pdf.js charge pour les images JPEG 2000 et JBIG2, fréquentes dans les plans scannés |
| `.tool-versions` | la version de Node.js, pour asdf |

| Dossier | Contenu |
|---|---|
| `src/` | le code de QuickDrawn : `main.ts` démarre l'application, `App.svelte` est l'écran principal, `ui/` ses parties, `i18n/` les textes en français et en anglais, `engine/` le moteur (`engine/open/` : l'ouverture des fichiers ; `engine/framing/` : le recadrage et la rotation ; `engine/detection/` : la détection par l'exemple) |
| `docs/` | la documentation : ce fichier, et `format-voies.md`, le fichier des voies à écrire pour chaque mur |
| `tools/` | les outils : `csv_to_routes.py` convertit le CSV des voies du site au format de QuickDrawn |
| `_existant/` | l'outil actuel de tracé des lignes, la maquette de la page du topo et son module d'affichage, copiés du site du club ; mode d'emploi et leçons tirées dans `_existant/LISEZMOI.md` |
| `_exemples/` | les plans, photos et captures de murs qui servent aux essais, dont le plan du mur du club, son image `plan-salle.png` et le tracé validé `plan-salle.json` (la référence pour mesurer la détection). Chaque image est décrite dans `_exemples/LISEZMOI.md` |
| `_essais/` | sorties et images de contrôle |

Les dossiers dont le nom commence par `_` restent sur l'ordinateur : ils ne sont pas dans git et ne
seront pas publiés (images sans droits de diffusion, code copié du site, QuickDrawn construit dans
`_dist/`). `node_modules/` (les outils installés par `npm install`) non plus : il se refait à la
demande.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm install` | installe les outils, après avoir récupéré le projet ou changé `package.json` |
| `npm run dev` | lance QuickDrawn pour travailler : la page se recharge à chaque modification du code |
| `npm run check` | vérifie le code : types, textes oubliés dans une langue, erreurs Svelte |
| `npm test` | lance les tests du moteur ; ceux qui portent sur `_exemples/` ne tournent que sur cet ordinateur, dont la mesure de la détection (voir plus bas) |
| `npm run build` | vérifie, puis construit QuickDrawn dans `_dist/` |
| `npm run preview` | sert la version construite, pour l'essayer telle quelle |

## Les textes de l'interface

Aucun texte n'est écrit directement dans l'écran. Chacun a un nom et se trouve dans
`src/i18n/fr.ts` et `src/i18n/en.ts`. Le français sert de modèle : un texte ajouté en français et
oublié en anglais (ou l'inverse) est signalé par `npm run check`. La langue suit celle du navigateur ;
les boutons FR et EN, en haut à droite, permettent d'en changer, et le navigateur garde ce choix.

## La détection

Chaque exemple est un petit morceau de l'image, découpé dans le cadre qu'on a entouré. QuickDrawn le
compare à chaque endroit de l'image et note leur ressemblance, de −1 à 1 ; cette note ne dépend ni de
la luminosité ni du contraste (« corrélation normalisée »). Un endroit qui ressemble plus à un
exemple que tous ses voisins devient un point trouvé.

- **Le curseur de sensibilité** fixe la ressemblance minimale : 0,9 à 0 %, 0,4 à 100 %, 0,6 à 60 %
  (le réglage de départ). Chaque genre a la sienne : en mode Dégaine, le curseur ne change pas les
  relais, et inversement. Les points gardés de justesse, à moins de 0,05 au-dessus de ce seuil,
  sont douteux : en orange.
  La recherche garde tout ce qui dépasse 0,4 ; le curseur ne fait que trier, d'où un résultat immédiat.
- **Les décisions prises point par point** (validé, douteux, retiré, ajouté seul) tiennent après
  une nouvelle recherche. Un point validé ou rendu douteux reste affiché quelle que soit la sensibilité.
  Il écarte les points de son genre trouvés dans son cadre (c'est lui, retrouvé), et ceux de l'autre
  genre dès qu'ils touchent son cadre : certains relais sont faits de deux dégaines, qu'un relais
  validé empêche de reprendre pour des dégaines. Un point retiré n'écarte que les points de son
  genre : une « dégaine » retirée peut être un relais. Un point ou un exemple que le cadre laisse
  dehors, après un recadrage plus serré, est gardé mais ni affiché ni compté : il revient si on
  élargit le cadre.
- Quand une dégaine et un relais sont trouvés au même endroit, celui qui ressemble le plus l'emporte.
  Chercher chaque genre à part n'est pas possible : une vraie dégaine ressemble à un relais à 0,65
  ou plus, et l'essai a donné près de 200 dégaines prises aussi pour des relais. Ajouter un exemple
  d'un genre peut donc changer quelques points de l'autre genre, là où les deux se disputent un
  endroit : c'est ainsi qu'un vrai relais remplace une fausse dégaine. Valider un point le fige.
- La recherche porte sur l'image tournée et redressée, coupée au cadre. Les points sont ensuite
  rendus dans les coordonnées de l'image d'origine, qui n'est jamais modifiée.
- **Les grands exemples** (sur une photo en très haute résolution) rendraient la recherche lente :
  l'image est alors réduite, juste assez pour que le plus petit exemple garde 12 pixels dans sa
  largeur. En dessous, les formes fines comme les dégaines se reconnaissent moins bien.
- **Comparer l'image à un exemple** prend environ une seconde sur le plan d'essai. QuickDrawn garde
  le résultat de chaque comparaison tant que l'image reste ouverte : un exemple ajouté ne demande
  que la sienne, un exemple retiré presque rien, et revenir à cette étape sans avoir changé le cadre,
  ou annuler une décision, retrouve aussitôt les points de la dernière recherche. De chaque comparaison, il ne garde que les endroits qui
  ressemblent assez à l'exemple (au moins 0,4), les autres ne changeant jamais le résultat : la
  mémoire utilisée reste petite, même sur une grande photo. Changer le cadre refait toutes les
  comparaisons. Sur une grande photo, ajouter ou retirer le plus petit exemple aussi : il fixe
  l'échelle de l'image réduite.

**La mesure** : pour chaque image de `_exemples/` qui a un fichier d'exemples `<nom>.examples.json`
(le cadre et les exemples qu'on donnerait à QuickDrawn) et un tracé de référence `<nom>.json`,
`npm test` lance la détection et compte les dégaines et relais trouvés, manqués et en trop, à 60 %.
Le test échoue s'il trouve moins de 90 % des dégaines ou 70 % des relais, ou plus de 10 % en trop.
Sur le plan d'essai, avec trois dégaines et trois relais pour exemples, il trouve presque toutes les
dégaines et les trois quarts des relais, avec presque rien en trop. Les relais manqués sont vus de
côté ou contre un bord de panneau : deux exemples de relais en plus suffisent à presque tous les
rattraper.

## D'où il vient

Le site du club a déjà une page de topo qui affiche le plan de son mur avec ses lignes de voies. Le
tracé de ces lignes est fait par `plan-lignes.py`, copié dans `_existant/` :

- il repère les dégaines comme de petites taches sombres, plus hautes que larges ;
- mais les relais, les pieds de ligne et les points de passage des lignes courbes sont donnés à la
  main dans `plan-reglages.json` ;
- les erreurs (bord de panneau pris pour une dégaine) se corrigent en donnant les dégaines à la main,
  en coordonnées de pixels, dans ce même fichier.

QuickDrawn veut aller plus loin : trouver aussi les relais tout seul, marcher sur le plan d'une autre
salle, et retoucher le tracé en cliquant sur l'image plutôt qu'en écrivant des coordonnées.

## Ce qu'on attend

À partir d'une image d'un mur d'escalade, plan ou photo, dans le plus de formats possible (PDF
compris) : détecter les dégaines et les relais de la manière la plus automatique possible, regrouper
les dégaines en lignes, repérer les profils (dalle, vertical, dévers…), retoucher le tracé à la main,
tracer le chemin de chaque voie, puis exporter le tout pour le site du club. Les lignes ne changent
presque jamais ; les voies, tous les quelques mois : QuickDrawn resservira à chaque renouvellement.

## Les exigences

- **Sur ordinateur** : QuickDrawn est un outil de préparation, utilisé sur ordinateur. C'est le site
  du club qui affiche le résultat sur téléphone.
- **En local** : QuickDrawn tourne sur l'ordinateur, dans le navigateur, sans être mis en ligne, et
  n'envoie rien sur internet.
- **Réutilisable** : données séparées du code (rien de propre à une salle dans le code), outils
  gardés dans le dépôt.
