# Le projet en détail

Ce qui est résumé dans le `README` : l'état du projet, le rangement des dossiers, d'où vient
QuickDrawn et ce qu'on en attend. Les besoins détaillés, les étapes et les choix techniques sont dans
**`BESOINS.md`**.

## Où en est le projet

Démarré le 04/12/2026. Le travail fait pour le site du club est copié ici comme point de départ.

| Étape de `BESOINS.md` | État |
|---|---|
| 1. Ouverture du fichier | faite le 04/12/2026 pour les images (JPEG, PNG, WebP, AVIF, GIF, BMP) et les PDF : une vignette par page, et pour chaque page son image en pleine résolution, JPEG 2000 et JBIG2 compris (le logo, les petites images et les masques sont écartés) ou la page entière dessinée à 300 dpi. Le 06/12/2026, l'ouverture d'un projet `.quickdrawn`. Restent : le HEIC et le TIFF (un message demande de convertir l'image), l'ouverture d'un `plan.json` |
| 2. Recadrage | fait le 04/12/2026 : quarts de tour, redressement de ±10° au curseur, cadre réglé en glissant ses bords, ses coins ou son intérieur, et limité à ce que l'image redressée remplit, zoom à la molette ; l'image d'origine n'est pas modifiée. Le cadre et la rotation sont enregistrés avec le projet (étape 7) |
| 3. Réglage de la détection | fait le 04/12/2026 : des onglets « Recadrage · Détection » passent d'une étape à l'autre. On choisit Relais ou Dégaine (Relais au départ), puis on entoure un relais ou une dégaine avec Maj + glisser (glisser seul déplace le plan) : un menu propose de l'ajouter seul, ou de l'ajouter et de chercher les semblables (un exemple). Un clic sur un point ou un exemple du genre choisi ouvre un menu de ce qu'on peut en faire : valider un point douteux, ou tous les points douteux de son genre d'un coup, rendre douteux un point sûr, retirer, remettre un point retiré (affiché en gris barré), retirer un exemple. La recherche tourne en arrière-plan, signalée par une barre qui glisse en haut de l'image ; elle garde ses comparaisons, si bien qu'un exemple ajouté ne demande que la sienne (environ une seconde) et qu'un exemple retiré ne demande presque rien, tant que l'échelle de travail ne change pas (voir plus bas). Le curseur de sensibilité, un par genre (il règle celui du genre choisi, à la souris ou à la molette), trie aussitôt les points trouvés. Compteurs en direct, points douteux en orange. Reste « reprendre les réglages d'un autre projet », que l'enregistrement des projets (étape 7) rend possible |
| 4. Lignes | fait le 05/12/2026 : un onglet « Lignes » trace les lignes à partir des points de la détection (colonnes de dégaines, relais, branches, moulinettes, numéros de gauche à droite, disques), puis tout se corrige au clic, comme décrit dans `BESOINS.md` : ajouter, déplacer, changer ou supprimer un point, rattacher une dégaine à une autre ligne, couper ou fusionner des lignes, faire une moulinette, déplacer un disque, changer un numéro et renuméroter les autres, relier les points un à un (« Relier à partir d'ici » : prolonger une ligne sans relais, tracer une branche ou un détour, ou descendre depuis un relais, en cliquant les points ou en les ajoutant en chemin là où la détection n'a rien trouvé), supprimer une ligne entière. Les tracés qui passent par les mêmes points se dessinent côte à côte. La ligne de ce qu'on clique est mise en évidence : les autres pâlissent, et ses points passent avant les leurs. Les endroits suspects sont comptés et montrés un par un ; un grand écart ou une ligne courte jugés justes ne sont plus signalés. En revenant de la détection, les lignes s'adaptent aux points trouvés en plus ou retirés, sans défaire les corrections. Le relais d'une branche porte son nom (24b), écrit au-dessus de lui : la liste des voies le donne aux voies qui y finissent (ajouté le 06/12/2026). Restent des essais sur d'autres murs |
| 5. Profils | fait le 06/12/2026 : un onglet « Profils » colore chaque tronçon des lignes (d'un point au suivant) selon son profil. Au départ, le mur n'a aucun profil : chaque tronçon est un trait gris en pointillés. On ajoute les profils au fur et à mesure (« Nouveau profil… » dans le menu, « Profils du mur… » en haut), chacun avec son libellé et son angle, et la couleur suit l'angle, sans saut : du bleu au violet pour les dalles, de l'orange au rouge pour les dévers. Un clic sur un disque ou un relais donne le profil choisi à toute la ligne ; un clic sur un point ou un tronçon fait partir le profil de là, en suivant la souris le long de la ligne, vers le haut ou vers le bas, jusqu'au clic ; un clic sur un pan, hors des lignes (QuickDrawn repère les pans du plan), choisit tous ses tronçons, et un clic sur l'un d'eux leur donne un profil à tous, même à ceux déjà réglés. « Il reste … tronçons sans profil » montre une par une, dans l'ordre de leurs numéros, les lignes qui en ont. Restent des essais sur des photos, où un pan n'est pas d'une teinte unie |
| 6. Voies | fait le 06/12/2026 : un onglet « Voies » charge la liste des voies (le fichier JSON décrit dans `format-voies.md`) ; une liste mal écrite est refusée avec la ligne et la colonne de l'erreur, et ce que le format attend à cet endroit. Chaque voie est rattachée à sa ligne par son numéro et dessinée comme sur le site : un trait à sa couleur, avec un liseré sombre, côte à côte avec les autres tronçon par tronçon (un peu plus fin que sur le site, et séparé des autres par un léger vide), et le disque de chaque ligne entouré des couleurs de ses voies. Les relais sont des losanges, comme aux autres étapes. Une voie finit au relais de sa ligne, ou à celui que la liste nomme (« 24b ») : QuickDrawn nomme les relais lui-même et écrit le nom des relais de branche sur le plan, aux étapes des lignes et des voies. Un clic sur une voie ou un disque ouvre les voies de la ligne, avec tout ce que la liste en dit : nom, ouvreur, mois d'ouverture, consignes, et le relais où finit la voie quand ce n'est pas celui de sa ligne. Les disques et les traits ont la taille de ceux du site pour le même écart entre les lignes (le réglage « Taille », de 50 % à 200 %, est supprimé le 06/12/2026). La liste des alertes sépare les erreurs, à corriger avant l'export, des avertissements, comme une couleur donnée par son seul code, absente de la palette ; un clic sur une alerte montre l'endroit sur le plan. Elle s'ouvre seule après un chargement, seulement s'il y a quelque chose à signaler ; sans alerte, son bouton est grisé (demandé le 06/12/2026). Le bouton « Modèle de liste » télécharge une liste à remplir d'après les lignes tracées : une voie par chemin des lignes qui ont leur disque, de gauche à droite sur une ligne, la première avec tous les champs en exemple et une consigne d'exemple sur sa ligne (un texte d'exemple, entre crochets, resté dans la liste est une erreur), et le nom du mur, la palette et les consignes des lignes de la liste déjà chargée (fait le 06/12/2026, décrit dans `format-voies.md`). Restent des essais sur d'autres murs |
| 7. Enregistrement et export | l'enregistrement du projet est fait le 06/12/2026 : tout seul dans le navigateur, et dans un fichier `.quickdrawn` téléchargé, qui se rouvre sur un autre ordinateur (voir plus bas). L'export pour le site est fait le 06/12/2026 : « Exporter les fichiers » télécharge une archive `grand-mur.zip` : le plan et ses lignes (`plan.json`, décrit dans `format-plan.md`), l'image du mur recadrée (`plan.webp`) et la liste des voies chargée, telle quelle (`routes.json`) ; il est bloqué par une erreur des lignes (dont une ligne qui sort de l'image ou qui finit sur un relais proposé, pas encore validé) ou de la liste des voies (ses avertissements ne le bloquent pas), ou par des lignes pas encore mises à jour après un changement du cadre ou de la détection (l'étape « Lignes » les met à jour dès qu'on l'ouvre), ou par une image recadrée trop grande pour le WebP (plus de 16 383 pixels de côté) ; le message suit les corrections. L'image du tracé à imprimer, prévue au départ, ne sera pas faite (décidé le 06/12/2026) |

Le 05/12/2026, les étapes ont été réorganisées : le regroupement en lignes et les corrections
manuelles se font ensemble, à l'étape 4 ; les profils, les voies, puis l'enregistrement et l'export
deviennent les étapes 5, 6 et 7.

Annuler et rétablir : fait le 04/12/2026 pour le recadrage et la détection, puis le 05/12/2026
pour les lignes, et le 06/12/2026 pour les profils et les voies, avec un historique par étape
(Ctrl+Z, Ctrl+Y ou Ctrl+Maj+Z, et les boutons « Annuler » et « Rétablir ») ; les étapes suivantes
auront chacune le leur.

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
| `src/` | le code de QuickDrawn : `main.ts` démarre l'application, `App.svelte` est l'écran principal, `ui/` ses parties, `i18n/` les textes en français et en anglais, `engine/` le moteur (`engine/open/` : l'ouverture des fichiers ; `engine/framing/` : le recadrage et la rotation ; `engine/detection/` : la détection par l'exemple ; `engine/lines/` : le tracé des lignes et leurs corrections ; `engine/profiles/` : les tronçons, la recherche des pans et les profils ; `engine/routes/` : la lecture de la liste des voies, leurs couleurs, leur rattachement aux lignes, leurs traits côte à côte, les alertes, et le modèle de liste à remplir ; `engine/project/` : l'enregistrement des projets, dans le navigateur et dans un fichier `.quickdrawn` ; `engine/export/` : l'export du plan, de son image et de la liste des voies pour le site, dans une archive zip ; `engine/testing/` : la lecture des images d'essai pour les mesures) |
| `docs/` | la documentation : ce fichier, `format-voies.md`, le fichier des voies à écrire pour chaque mur, et `format-plan.md`, le plan exporté pour le site |
| `tools/` | les outils : `csv_to_routes.py` convertit le CSV des voies du site au format de QuickDrawn ; `invent_plan.py` dessine deux murs inventés dans le style d'un plan, chacun avec une ligne à branche ; le second a aussi un passage dans un toit, deux lignes qui montent au même relais et une moulinette. Pour chacun, il écrit son tracé de référence, ses exemples et les profils de ses lignes, ligne par ligne et tronçon par tronçon (`python3 tools/invent_plan.py _essais/plans-inventes`). Ces images ne viennent d'aucune vraie salle ; copiées dans `_exemples/`, elles servent aux mesures de `npm test` |
| `input/` | l'exemple publié : le mur inventé avec un toit, renommé `plan`. `plan.png` est son image ; `plan.routes.json` sa liste des voies (65 voies, dont deux jusqu'au relais de la branche 6b) ; `plan.quickdrawn` son projet, à l'étape des voies. Le projet suit le parcours d'un utilisateur : la détection avec les exemples de l'outil, les 19 dégaines du toit qu'elle manque ajoutées à la main, les points douteux validés, les lignes corrigées d'après le tracé de référence, les endroits signalés vus, un profil pour chaque tronçon et la liste des voies chargée. On y trouve les cas limites : la branche de la ligne 6, le relais commun aux lignes 19 et 20, la moulinette 22 |
| `output/` | ce que QuickDrawn exporte de `input/plan.quickdrawn` avec « Exporter les fichiers » : le contenu de l'archive `plan.zip`, soit `plan.json`, le plan et ses lignes (décrit dans `docs/format-plan.md`), `plan.webp`, l'image du mur recadrée, et `routes.json`, la liste des voies `input/plan.routes.json` telle quelle |
| `_existant/` | l'outil actuel de tracé des lignes, la maquette de la page du topo et son module d'affichage, copiés du site du club ; mode d'emploi et leçons tirées dans `_existant/LISEZMOI.md` |
| `_exemples/` | les plans, photos et captures de murs qui servent aux essais, avec, pour certaines, leur tracé validé `<nom>.json` (la référence pour mesurer la détection). Chaque image est décrite dans `_exemples/LISEZMOI.md` |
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
| `npm test` | lance les tests du moteur ; ceux qui portent sur `_exemples/` ne tournent que sur cet ordinateur, dont les mesures de la détection et des lignes (voir plus bas) |
| `npm run build` | vérifie, puis construit QuickDrawn dans `_dist/` |
| `npm run preview` | sert la version construite, pour l'essayer telle quelle |

## Les textes de l'interface

Aucun texte n'est écrit directement dans l'écran. Chacun a un nom et se trouve dans
`src/i18n/fr.ts` et `src/i18n/en.ts`. Le français sert de modèle : un texte ajouté en français et
oublié en anglais (ou l'inverse) est signalé par `npm run check`. La langue suit celle du navigateur ;
les boutons FR et EN, en haut à droite, permettent d'en changer, et le navigateur garde ce choix
(s'il interdit de garder les données du site, le choix dure jusqu'à la fermeture de la page).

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
- **Comparer l'image à un exemple** prend environ une seconde sur un plan de mur. QuickDrawn garde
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
Sur les images d'essai, avec trois dégaines et trois relais pour exemples, il trouve presque toutes les
dégaines et les trois quarts des relais, avec presque rien en trop. Les relais manqués sont vus de
côté ou contre un bord de panneau : deux exemples de relais en plus suffisent à presque tous les
rattraper.

## Les lignes

Le tracé automatique part des points que la détection garde. Toutes les distances s'y comptent en
**écarts**, l'écart habituel entre deux dégaines d'une ligne, mesuré sur l'image (la médiane des
distances de chaque dégaine à la plus proche au-dessus d'elle) : rien n'y dépend de la taille de
l'image ni de la salle.

- **Les colonnes** se forment de bas en haut : chaque dégaine est reliée à la plus proche au-dessus
  d'elle, dans un cône de 35° autour de la direction de sa colonne, à moins de 2,2 écarts ; un pas
  de côté coûte deux fois plus qu'un pas en avant, si bien qu'une ligne courbe est suivie sans
  sauter sur sa voisine. Une colonne s'arrête quand un relais convient mieux que toute dégaine.
- **Les relais** sont rattachés aux colonnes, le plus proche d'abord. Une colonne sans relais prend
  sa dégaine du haut comme relais si elle est à la hauteur des autres (à moins d'un demi-écart de
  leur rangée) ; sinon, un relais douteux est proposé là où la colonne, prolongée, croise cette
  rangée, sauf s'il y a déjà un relais à moins de la largeur d'un relais : la ligne est alors
  signalée sans relais. Un relais sans colonne devient une moulinette.
- **Une branche** est une colonne qui a son relais et commence haut, à plus de 2 écarts au-dessus
  des pieds des lignes voisines : elle devient un chemin de la ligne de la dégaine juste en dessous.
- **Les points douteux** sont gardés quand ils sont alignés avec d'autres (une colonne d'au moins
  trois dégaines). Ils sont mis de côté, affichés en gris pointillé, quand ils sont trouvés deux
  fois (à moins d'un demi-écart d'un point sûr du même genre) ou qu'aucune ligne ne les prend.
- **Les disques** se posent 1,2 écart sous la dégaine la plus basse, et s'écartent s'ils se
  touchent, seulement pour les lignes qui finissent sur un relais ; ces lignes sont numérotées de
  gauche à droite d'après leur disque, puis celles sans relais, dont le numéro ne se voit pas.
- **Les endroits suspects** : une ligne sans relais, un écart de plus de 1,75 écart entre deux
  points (sans doute une dégaine manquée), une ligne de deux dégaines ou moins, un point douteux,
  deux lignes du même numéro.

Les corrections ne retracent jamais tout : chacune ne change que les lignes qu'elle touche.

**La mesure** : sur chaque image de `_exemples/` qui a un tracé de référence, `npm test` retrace les
lignes deux fois. À partir des points de la référence, il doit retrouver exactement ses lignes, ses
branches et sa moulinette, sans endroit suspect. À partir des points de la détection, il compte les
liens justes entre deux points voisins d'une ligne, les liens faux et les numéros justes ; il
échoue s'il trouve moins de 90 % des liens ou plus de 5 % de liens faux. Sur les images d'essai,
avec les mêmes exemples que la mesure de la détection, il trouve tous les liens de la référence,
aucun faux, et toutes les lignes bien numérotées ; les endroits qu'il signale à vérifier sont des
points douteux, et les dégaines que la détection manque.

## Les profils

Un **tronçon** va d'un point d'une ligne au suivant ; le premier part du disque. Il est connu par
ses deux bouts : quand une ligne fait un détour par les dégaines d'une autre, son tronçon qui
rejoint l'autre ligne est à elle, et les tronçons communs au-dessus ne comptent qu'une fois. Le
tronçon qui part d'un disque est celui de sa ligne : deux moulinettes au même relais ont chacune
le leur (corrigé le 06/12/2026 ; avant, elles n'en avaient qu'un à elles deux). Un **profil** a un
libellé et un angle, entre -90° et 90° : 0° pour un mur vertical, en dessous pour une dalle,
au-dessus pour un dévers. Au départ, un mur n'a aucun profil ; le premier ajouté prend 0°, les
suivants l'angle du plus raide plus 15°, à régler. Dans la légende et les menus, les profils sont
rangés par angle.

- **Les couleurs** suivent l'angle, sans saut : violet à −30° et au-delà, bleu à −10°, vert à 0°,
  orange à 12°, rouge à 45°, rouge sombre à 90°, et entre ces repères un mélange des deux voisins,
  calculé comme l'œil voit les couleurs (dans l'espace OKLab : la clarté et la teinte y changent
  régulièrement). Les angles qu'ont la plupart des murs s'étalent ainsi sur toute l'échelle, et un
  toit se distingue d'un gros dévers. Revers : deux profils d'angles très proches ont des couleurs
  presque pareilles.
- **Les pans** : sur un plan, chaque pan plat est d'une teinte unie. QuickDrawn prend l'image
  redressée et coupée au cadre, la réduit à 400 000 pixels au plus, et la lisse (la médiane sur
  7 pixels, qui efface les traits fins et les prises dessinées). Un pan part d'un pixel et gagne de
  proche en proche les pixels voisins dont la teinte diffère de 12 au plus de celle de ce premier
  pixel (sur la somme des écarts des trois couleurs, de 0 à 255 chacune) : comparée au premier
  pixel plutôt qu'au voisin, une teinte qui change peu à peu ne fait pas déborder le pan sur le
  suivant. Les zones plus petites que la moitié d'un carré d'un écart de côté sont laissées de
  côté. La recherche prend 0,1 à 0,2 seconde sur le plan d'essai ; elle n'est refaite que si le cadre
  change, ou si elle a échoué.
- **Le pan d'un tronçon** est celui qui couvre la plus grande partie de son trait, s'il en couvre au
  moins un tiers. Sinon le tronçon est « hors pan ». **Un clic sur un pan**, hors des lignes,
  choisit les tronçons posés sur ce pan, s'il en a.
- **Toute la ligne**, d'un clic sur son disque ou un relais : tous les tronçons de ses chemins, y
  compris ceux qu'elle partage avec une autre ligne.
- **Le tracé le long d'une ligne** : chaque chemin d'une ligne est une suite de points, du bas vers
  le haut. Le tracé va de l'endroit cliqué jusqu'au tronçon de la ligne le plus proche de la souris,
  en suivant un chemin qui passe par les deux : vers le haut ou vers le bas, sur le tronc ou sur une
  branche. Depuis un point, il commence par le tronçon du côté où va la souris.
- **Un tronçon sans profil** est dessiné en trait gris fin, en pointillés. Chaque choix est gardé
  avec les deux bouts de son tronçon : une ligne corrigée à l'étape d'avant garde les choix des
  tronçons qui restent, et un tronçon que la correction avait fait disparaître retrouve son profil
  si elle est annulée.
- **Au clavier**, quand le menu est ouvert, les touches 1 à 9 choisissent les profils dans l'ordre
  du menu : celles de la rangée des chiffres (sans Maj sur un clavier AZERTY) ou du pavé numérique.
  Une action qui ne change rien (un profil redonné aux tronçons qui l'ont déjà, un libellé retapé
  à l'identique) n'ajoute rien à annuler.

**La mesure** : pour chaque image de `_exemples/` qui a un tracé de référence et un fichier
`<nom>.profiles.json` (la suite des profils de chaque ligne, de bas en haut, comme le site du club
les donne), `npm test` cherche les pans et vérifie que chaque ligne traverse au moins autant de pans
que son profil a de parties : un profil ne peut changer qu'en passant d'un pan à un autre. Il échoue
si moins de 90 % des lignes y arrivent. Sur le plan d'essai, les tronçons des lignes de référence se
posent sur 17 pans (un seul tronçon est hors pan), et 25 lignes sur 26 y arrivent : la dernière
ne passe que sur deux pans, pour un profil en trois parties.

## Les voies

La **liste des voies** est le fichier JSON que l'utilisateur écrit pour chaque mur (voir
`format-voies.md`). QuickDrawn la lit avec son propre lecteur de JSON, qui retient la ligne de
chaque valeur : une erreur est signalée à sa ligne et à sa colonne, avec ce que le format attend à
cet endroit (« ligne 12 : erreur dans « date » de la voie n° 5. Année et mois : "date":
"2026-08". »). Un champ que le format n'a pas est refusé de la même façon, avec les champs
possibles à cet endroit : une faute de frappe (« ancor ») ferait sinon perdre le relais sans rien
dire. Une liste qui ne peut pas être lue n'est pas prise : les voies d'avant restent. Le
projet garde le texte de la liste telle qu'elle a été chargée, et la relit à chaque ouverture.
La liste dit tout des voies : l'écran des voies la vérifie et la montre, et rien ne s'y règle voie
par voie.

- **Les noms des relais** sont donnés d'après les lignes tracées, à chaque fois qu'on les
  regarde : le relais où monte le premier chemin d'une ligne prend son numéro (s'il est partagé, le
  plus petit numéro) ; un relais où ne montent que d'autres chemins prend le numéro de la première
  de leurs lignes, par numéro, et une lettre, de b à z, dans l'ordre où ses chemins ont été tracés.
  Une correction des lignes peut changer des noms : un chemin d'une ligne de plus petit numéro qui
  monte au relais d'une branche lui donne son numéro, et décale les lettres des branches de l'autre
  ligne ; une branche supprimée décale les lettres de celles tracées après elle. Le projet garde
  donc, avec la liste des voies, les noms des relais au moment où elle a été chargée : quand un nom
  qu'elle écrit ne désigne plus le même relais, c'est une erreur, qui dit le nom d'aujourd'hui de
  l'ancien relais (choix du 06/12/2026, plutôt que de garder les noms une fois donnés, qui aurait
  demandé de les tenir à jour à chaque correction des lignes). Seuls les noms à lettre sont écrits
  sur le plan, au-dessus de leur relais : celui d'un relais de ligne est le numéro de son disque.
- **Le rattachement** : une voie va sur la ligne qui porte son numéro, parmi celles qui ont un
  disque (le numéro des autres ne se voit pas). Elle suit le premier chemin de la ligne ou, si la
  liste nomme un relais, le chemin de sa ligne qui y monte (majuscules et accents mis à part ; le
  numéro d'une ligne à disque désigne toujours le relais de son premier chemin, même partagé). Si
  aucun chemin de la ligne n'y monte, ou plusieurs, c'est une erreur, et la voie est dessinée sur le
  premier chemin de sa ligne. Deux lignes à disque du même numéro sont aussi une erreur : leurs
  voies vont toutes sur l'une d'elles, en attendant que les numéros soient changés à l'étape
  « Lignes ».
- **L'ordre** : les voies vont de gauche à droite, par le disque de leur ligne, puis, sur une ligne,
  dans l'ordre de la liste, quelle que soit leur cotation (décidé le 06/12/2026 ; le site les range
  par cotation croissante). C'est l'ordre des traits côte à côte, et celui des couleurs autour du
  disque, en partant du haut, dans le sens des aiguilles d'une montre.
- **Côte à côte, tronçon par tronçon** : sur chaque tronçon, les traits sont centrés sur le nombre
  de voies qui y passent, quelle que soit leur ligne. Là où ce nombre change (une branche qui part),
  le trait se décale d'un cran au point, s'il ne peut pas tourner en un angle proche du point.
- **Le dessin**, comme sur le site : un trait de la couleur de la voie, un peu transparent, sur un
  liseré sombre plus large ; une voie bicolore en tirets qui alternent ses deux couleurs, et sa part
  de l'anneau du disque coupée en deux ; les voies d'une moulinette en tirets séparés par des vides.
  Sous les voies, les chemins des lignes en trait gris fin montrent ceux qu'une voie peut prendre ;
  par-dessus le bout des traits, les relais sont des losanges gris, de la même taille qu'aux autres
  étapes.
- **La taille** : le site dessine avec un disque de rayon 19, des traits larges de 4,5 et espacés de
  5,5, sur un plan où deux disques voisins sont à 52 pixels l'un de l'autre (l'écart habituel, la
  médiane). QuickDrawn mesure cet écart sur le mur et en déduit les mêmes tailles de disque ; ses
  traits sont un peu plus fins (3,5, avec le même liseré de 0,9 de chaque côté) et séparés par un
  léger vide (2) : ils sont espacés de 7,3 (essayé le 06/12/2026). La taille n'est pas exportée : le
  site la déduit lui-même de l'écart entre ses disques. Le réglage « Taille », qui la multipliait de
  50 % à 200 %, est supprimé (le 06/12/2026).
- **Les chevauchements** : deux tronçons qui n'ont ni point ni voie en commun, plus proches que la
  moitié de leurs largeurs, ou deux disques dont les anneaux de couleurs se touchent. Avec la liste
  du club sur les lignes du tracé de référence, il n'y en a aucun à la taille du site ; à 150 %
  (essayé avec le réglage « Taille », supprimé depuis), les disques de 16 paires de lignes voisines
  sur 25 se touchent.

## L'enregistrement des projets

Un projet, c'est une image et tout le travail fait dessus : le recadrage, les exemples, la
sensibilité et les décisions de la détection, les lignes et leurs corrections (et si elles suivent
le cadre et la détection actuels), les profils, les voies, et l'étape affichée.

- **Dans le navigateur** : QuickDrawn enregistre le projet ouvert une demi-seconde après chaque
  changement, et tout de suite quand on quitte l'onglet ou qu'on ouvre un autre fichier. L'écran de
  départ liste les projets enregistrés, le plus récent en haut, avec une vignette, la date de la
  dernière modification et l'étape où on l'a laissé ; « Reprendre » le rouvre à cette étape,
  « Supprimer » l'efface après confirmation. Un projet qui ne peut plus être lu reste listé comme
  « Projet illisible », avec la raison, et ne peut qu'être supprimé. Si le navigateur refuse
  d'enregistrer (stockage plein ou interdit), on travaille quand même, et un message invite à
  télécharger le projet. Le navigateur range ces données par adresse : il ne les
  retrouve que si QuickDrawn est ouvert à la même adresse (celle de `npm run dev` :
  `http://localhost:5173`). Elles sont perdues si on efface les données du navigateur.
- **Dans un fichier** : « Télécharger le projet », en haut, produit un fichier `.quickdrawn` qui
  porte le nom de l'image. On le rouvre comme une image, depuis l'écran de départ, sur n'importe
  quel ordinateur où QuickDrawn est installé ; il devient alors un nouveau projet du navigateur.
- **Le format** : un texte JSON, avec des noms en anglais comme le code. Il commence par le nom du
  format (`quickdrawn-project`) et son numéro de version, puis le travail, et finit par l'image,
  telle qu'elle a été ouverte, écrite en base64 : le fichier pèse un tiers de plus que l'image. Le
  format est en version 1 : le 06/12/2026, il est reparti de zéro, sans tenir compte des
  changements faits pendant le développement, et les projets enregistrés avant ne s'ouvrent plus.
- **La lecture vérifie chaque valeur**, pour un fichier comme pour un projet du navigateur : un
  fichier abîmé est refusé avec l'endroit de la valeur fausse (`wall.points[3].centre.x`), et un
  projet d'une version plus récente demande de mettre QuickDrawn à jour.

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
