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
| 3 à 8 | à faire |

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
| `src/` | le code de QuickDrawn : `main.ts` démarre l'application, `App.svelte` est l'écran principal, `ui/` ses parties, `i18n/` les textes en français et en anglais, `engine/` le moteur (`engine/open/` : l'ouverture des fichiers ; `engine/framing/` : le recadrage et la rotation) |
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
| `npm test` | lance les tests du moteur ; ceux qui portent sur `_exemples/` ne tournent que sur cet ordinateur |
| `npm run build` | vérifie, puis construit QuickDrawn dans `_dist/` |
| `npm run preview` | sert la version construite, pour l'essayer telle quelle |

## Les textes de l'interface

Aucun texte n'est écrit directement dans l'écran. Chacun a un nom et se trouve dans
`src/i18n/fr.ts` et `src/i18n/en.ts`. Le français sert de modèle : un texte ajouté en français et
oublié en anglais (ou l'inverse) est signalé par `npm run check`. La langue suit celle du navigateur ;
les boutons FR et EN, en haut à droite, permettent d'en changer, et le navigateur garde ce choix.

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
