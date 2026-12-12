# Le projet en détail

Où en est Quickdrawn, le rangement de ses dossiers, ses commandes, et son fonctionnement : les
méthodes, les réglages et les mesures. Ce qu'il doit faire, et pourquoi, est dans **`besoins.md`** ;
les fichiers qu'il lit et écrit, dans `format-voies.md` (la liste des voies) et `format-plan.md`
(l'export pour le site).

## Où en est le projet

Démarré le 04/12/2026. Les sept étapes de `besoins.md` sont faites, chacune avec son historique
d'annulation :

| Étape | Faite le |
|---|---|
| 1. Ouverture du fichier | 04/12/2026 ; les projets `.quickdrawn` le 06/12/2026 |
| 2. Recadrage | 04/12/2026 |
| 3. Réglage de la détection | 04/12/2026 |
| 4. Lignes | 05/12/2026 ; les jalons et les commentaires le 07/12/2026 ; les grandes voies (relais intermédiaires, reliage dans les deux sens depuis un relais) le 07/12/2026 |
| 5. Profils | 06/12/2026 |
| 6. Voies | 06/12/2026, avec le modèle de fichier ; les voies par longueur le 07/12/2026 |
| 7. Enregistrement et export | 06/12/2026 |

Ce qui reste à faire est dans `a-faire.md`, les défauts constatés et pas encore corrigés dans
`anomalies.md`.

## Le rangement

À la racine :

| Fichier | Contenu |
|---|---|
| `README.md`, `README.fr.md` | la présentation courte, en anglais et en français : les deux disent la même chose |
| `CLAUDE.md` | les consignes pour Claude Code, l'assistant de code ; celles d'un poste ou d'une personne vont dans `CLAUDE.local.md`, qui reste sur l'ordinateur |
| `LICENSE` | le texte de la GNU GPL version 3 ; Quickdrawn est sous cette version ou une ultérieure |
| `index.html` | la page que le navigateur ouvre ; elle charge le code de `src/` |
| `package.json`, `package-lock.json` | les outils utilisés (Vite, Svelte, TypeScript), leurs versions exactes et les commandes `npm run …` |
| `vite.config.ts`, `tsconfig.json` | les réglages de Vite et de TypeScript (mode strict) ; Vite sert aussi les décodeurs que pdf.js charge pour les images JPEG 2000 et JBIG2, fréquentes dans les plans scannés |
| `.tool-versions` | la version de Node.js, pour asdf |
| `.github/workflows/ci.yml` | ce que GitHub fait à chaque envoi : vérifier, construire et tester ; sur `main`, publier Quickdrawn sur GitHub Pages, à l'adresse `/quickdrawn/` que pdf.js doit connaître pour trouver ses décodeurs |

| Dossier | Contenu |
|---|---|
| `src/` | le code : `main.ts` démarre l'application, `App.svelte` est l'écran principal, `ui/` ses parties, `i18n/` les textes en français et en anglais, et `engine/` le moteur, rangé par étape : `open/` (l'ouverture des fichiers), `framing/` (le recadrage et la rotation), `detection/`, `lines/` (le tracé des lignes, leurs corrections, leurs longueurs et les noms des relais), `profiles/` (les tronçons, les pans et les profils), `routes/` (la liste des voies, leurs couleurs, leur rattachement aux longueurs, leurs traits côte à côte, les alertes et le modèle de fichier), `project/` (l'enregistrement des projets), `export/` (l'archive pour le site), et `testing/` (la lecture des images d'essai pour les mesures) |
| `docs/` | la documentation : `besoins.md`, ce que doit faire Quickdrawn, et pourquoi ; ce fichier ; `a-faire.md`, ce qui reste à faire ; `anomalies.md`, les défauts connus ; `format-voies.md` et `format-plan.md`, les fichiers que Quickdrawn lit et écrit ; `contribuer.md`, les règles pour travailler sur Quickdrawn ; `screenshots.md`, les captures d'écran de chaque onglet, dont les images sont dans `screenshots/` |
| `tools/` | `csv_to_routes.py` convertit le CSV des voies du site au format de Quickdrawn. `invent_plan.py` dessine deux murs inventés dans le style d'un plan, chacun avec son tracé de référence, ses exemples et les profils de ses lignes (`python3 tools/invent_plan.py <dossier>`, qui crée le dossier s'il n'existe pas) : le premier a une ligne à branche, le second aussi un toit, deux lignes qui montent au même relais et une moulinette. Ces images ne viennent d'aucune vraie salle ; copiées dans `_exemples/`, elles servent aux mesures de `npm test`. `screenshots.py` refait les captures d'écran de `docs/screenshots.md`, en français et en anglais, sur l'exemple publié (`python3 tools/screenshots.py docs/screenshots`, une fois Quickdrawn servi par `npx vite preview --port 5199 --strictPort`). `git-hooks/commit-msg` vérifie la forme des messages de commit (`docs/contribuer.md`, « Git ») |
| `input/` | l'exemple publié : le second mur inventé, renommé `plan`. `plan.png` est son image, `plan.routes.json` sa liste des voies (65 entrées, une par voie et par longueur : 59 voies partent du pied), `plan.quickdrawn` son projet, à l'étape des voies. Le projet suit le parcours d'un utilisateur : la détection avec les exemples de l'outil, les 19 dégaines du toit qu'elle manque ajoutées à la main, les points douteux validés, les lignes corrigées, quatre jalons ajoutés, quatre commentaires (sur le disque de la moulinette 22, le relais commun aux lignes 19 et 20, une dégaine de la ligne 2 et le jalon de la ligne 10), un profil pour chaque tronçon et la liste des voies chargée. On y trouve les cas limites : le relais commun aux lignes 19 et 20, la moulinette 22, qui ne monte pas droit (deux jalons), le haut des lignes 10 et 16, qui s'écarte avant le relais (un jalon chacune), et trois grandes voies, faites en modifiant le projet : la ligne 2, de deux longueurs (relais 2-1) ; les lignes 4 et 5, côte à côte, de deux et trois longueurs, la ligne 5 traversant en biais jusqu'au relais 4-1, montant avec la ligne 4 jusqu'à son relais (les longueurs 4.2 et 5.2), puis revenant en biais à son propre relais (les deux dégaines au coin de ces traversées ont été supprimées) ; la ligne 6, de deux longueurs, dont la branche, qui part de son relais 6-1, est une variante de la deuxième (6.2 et 6b.2). Le relais du haut de la colonne 4 et quatre dégaines de la colonne 5, que ces changements laissaient sans ligne, ont été supprimés ; sans elles, l'écart habituel entre les points change un peu, et le grand écart sous le relais de la ligne 12, juste au-dessus du seuil, a été écarté comme les trois autres |
| `output/` | ce que Quickdrawn exporte de `input/plan.quickdrawn` : le contenu de l'archive `plan.zip` (`plan.json`, `plan.webp` et `routes.json`) |
| `_exemples/` | les plans, photos et captures de murs qui servent aux essais, avec, pour certaines, leur tracé validé `<nom>.json`, la référence pour mesurer la détection. Chaque image est décrite dans `_exemples/LISEZMOI.md` |
| `_dist/` | Quickdrawn construit, par `npm run build` |

Les dossiers dont le nom commence par `_` restent sur l'ordinateur : ils ne sont pas dans git et ne
seront pas publiés. `node_modules/` (les outils installés par `npm install`) non plus : il se refait
à la demande.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm install` | installe les outils, après avoir récupéré le projet ou changé `package.json` |
| `npm run dev` | lance Quickdrawn pour travailler : la page se recharge à chaque modification du code |
| `npm run check` | vérifie le code : types, code inutilisé, textes oubliés dans une langue, erreurs Svelte |
| `npm test` | lance les tests du moteur ; ceux qui portent sur `_exemples/`, dont les mesures de la détection, des lignes et des pans, ne tournent que sur cet ordinateur |
| `npm run build` | vérifie, puis construit Quickdrawn dans `_dist/` |
| `npm run preview` | sert la version construite, pour l'essayer telle quelle |

## Les textes de l'interface

Aucun texte n'est écrit directement dans l'écran. Chacun a un nom et se trouve dans
`src/i18n/fr.ts` et `src/i18n/en.ts`. Le français sert de modèle : un texte ajouté en français et
oublié en anglais (ou l'inverse) est signalé par `npm run check`. La langue suit celle du
navigateur ; les boutons FR et EN, en haut à droite, en changent, et le navigateur garde ce choix
(s'il interdit de garder les données du site, le choix dure jusqu'à la fermeture de la page).

## La détection

Chaque exemple est un petit morceau de l'image, découpé dans le cadre qu'on a entouré. Quickdrawn le
compare à chaque endroit de l'image et note leur ressemblance, de −1 à 1 ; cette note ne dépend ni
de la luminosité ni du contraste (« corrélation normalisée »). Un endroit qui ressemble plus à un
exemple que tous ses voisins devient un point trouvé.

- **Le curseur de sensibilité** fixe la ressemblance minimale : 0,9 à 0 %, 0,4 à 100 %, 0,6 à 60 %
  (le réglage de départ). Chaque genre a la sienne. Les points gardés de justesse, à moins de 0,05
  au-dessus du seuil, sont douteux. La recherche garde tout ce qui dépasse 0,4 : le curseur ne fait
  que trier, d'où un résultat immédiat.
- **Les décisions prises point par point** (validé, douteux, retiré, ajouté seul) tiennent après une
  nouvelle recherche. Un point validé ou rendu douteux reste affiché quelle que soit la
  sensibilité. Il écarte les points de son genre trouvés dans son cadre (c'est lui, retrouvé), et
  ceux de l'autre genre dès qu'ils touchent son cadre : certains relais sont faits de deux
  dégaines, qu'un relais validé empêche de reprendre pour des dégaines. Un point retiré n'écarte
  que les points de son genre : une « dégaine » retirée peut être un relais. Un point ou un exemple
  que le cadre laisse dehors, après un recadrage plus serré, est gardé, mais ni affiché ni compté :
  il revient si on élargit le cadre.
- **Une dégaine et un relais trouvés au même endroit** : celui qui ressemble le plus l'emporte.
  Chercher chaque genre à part n'est pas possible : une vraie dégaine ressemble à un relais à 0,65
  ou plus, et l'essai a donné près de 200 dégaines prises aussi pour des relais. Ajouter un exemple
  d'un genre peut donc changer quelques points de l'autre genre, là où les deux se disputent un
  endroit : c'est ainsi qu'un vrai relais remplace une fausse dégaine. Valider un point le fige.
- La recherche porte sur l'image tournée et redressée, coupée au cadre. Les points sont ensuite
  rendus dans les coordonnées de l'image d'origine, qui n'est jamais modifiée.
- **Les grands exemples**, sur une photo en très haute résolution, rendraient la recherche lente :
  l'image est alors réduite, juste assez pour que le plus petit exemple garde 12 pixels dans sa
  largeur. En dessous, les formes fines comme les dégaines se reconnaissent moins bien.
- **Comparer l'image à un exemple** prend environ une seconde sur un plan de mur. Quickdrawn garde
  le résultat de chaque comparaison tant que l'image reste ouverte : un exemple ajouté ne demande
  que la sienne, un exemple retiré presque rien, et revenir à l'étape sans avoir changé le cadre, ou
  annuler une décision, retrouve aussitôt les points de la dernière recherche. De chaque
  comparaison, il ne garde que les endroits qui ressemblent assez à l'exemple (au moins 0,4) : la
  mémoire utilisée reste petite, même sur une grande photo. Changer le cadre refait toutes les
  comparaisons ; sur une grande photo, ajouter ou retirer le plus petit exemple aussi, car il fixe
  l'échelle de l'image réduite.

**La mesure** : pour chaque image de `_exemples/` qui a un fichier d'exemples `<nom>.examples.json`
(le cadre et les exemples qu'on donnerait à Quickdrawn) et un tracé de référence `<nom>.json`,
`npm test` lance la détection et compte les dégaines et relais trouvés, manqués et en trop, à 60 %,
avec une tolérance de quelques pixels. Le test échoue s'il trouve moins de 90 % des dégaines ou
70 % des relais, ou plus de 10 % en trop. Sur les images d'essai, avec trois dégaines et trois
relais pour exemples, il trouve presque toutes les dégaines et les trois quarts des relais, avec
presque rien en trop. Les relais manqués sont vus de côté ou contre un bord de panneau : deux
exemples de relais en plus suffisent à presque tous les rattraper.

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
  rangée, sauf s'il y a déjà un relais à moins de la largeur d'un relais : des colonnes qui montent
  vers le même endroit vont vers des relais que la détection a manqués, et la ligne est alors
  signalée sans relais. Un relais sans colonne devient une moulinette.
- **Une branche** est une colonne qui a son relais et commence haut, à plus de 2 écarts au-dessus
  des pieds des lignes voisines : elle devient un chemin de la ligne de la dégaine juste en dessous.
- **Les points douteux** sont gardés quand ils sont alignés avec d'autres (une colonne d'au moins
  trois dégaines). Ils sont mis de côté, en gris pointillé, quand ils sont trouvés deux fois (à
  moins d'un demi-écart d'un point sûr du même genre) ou qu'aucune ligne ne les prend.
- **Les disques** se posent 1,2 écart sous le point le plus bas de la ligne, dégaine ou jalon. Sous
  un jalon, ils remontent d'une demi-hauteur de dégaine, puisque le cadre d'une dégaine descend
  d'autant sous son centre : l'écart vu reste le même, et un jalon à peine plus bas qu'une dégaine
  laisse le disque sous elle. Ils s'écartent s'ils se touchent ; celui d'une moulinette,
  sous le bas de son chemin (son relais, ou son jalon le plus bas), à la hauteur des disques
  voisins, ou plus bas quand son jalon le plus bas descend plus bas. Seules les lignes qui finissent
  sur un relais en ont un ; elles sont numérotées de gauche à droite d'après leur disque, puis
  celles sans relais, dont le numéro ne se voit pas. À l'écran, un disque a un rayon de 11 pixels à
  tous les zooms.
- **Les endroits suspects** : une ligne sans relais, un écart de plus de 1,75 écart entre deux
  dégaines ou relais qui se suivent, les jalons mis à part (sans doute une dégaine manquée), une
  ligne de deux dégaines ou moins, un point douteux, deux lignes du même numéro.
  « Ne plus signaler » écarte un grand écart ou une ligne très courte ; s'il en reste d'autres du
  même genre, le menu demande s'il faut les écarter aussi. Seuls ceux signalés à ce moment le sont :
  un autre, apparu ensuite, est de nouveau signalé. Un grand écart sur un tronçon que deux lignes
  partagent ne compte qu'une fois, et son cercle se place au milieu du trait dessiné, qui passe par
  les jalons.
- **Les jalons** se placent à la main : la détection ne les cherche pas, et « Retracer toutes les
  lignes » les perd. Ils n'entrent pas dans l'écart habituel. Une ligne faite d'un relais et de
  jalons, sans dégaine, est une moulinette. Laissés sans ligne (un chemin supprimé, par exemple),
  ils sont supprimés : ils ne servent qu'à faire passer un trait. Une dégaine trouvée par la
  détection et changée en jalon quitte la détection, qui ne remet plus de dégaine à cet endroit. Une
  moulinette est en tirets sur tout son chemin, jalons compris. À l'écran, un jalon est un rond
  plein d'un rayon de 4 pixels à tous les zooms.
- **Les commentaires** sont écrits sur un point, ou sur le disque d'une ligne, et gardés avec lui
  dans le projet ; une ligne sans disque montre le sien dans le menu de ses traits. Les espaces
  autour du texte sont retirés ; un commentaire vide n'en est pas un, et le supprime. Un commentaire
  retapé à l'identique n'ajoute rien à annuler. Une ligne reprise entière par un chemin, en
  reliant, donne le sien à la ligne qui la reprend, qui a alors les deux, le sien d'abord, séparés
  par « / » (une seule fois s'ils sont pareils).
  Quand une ligne est coupée, le sien va à la partie du haut, qui monte au relais et prend le
  disque. À l'écran, la bulle mesure 16 pixels sur 12 à tous les zooms : gris ardoise foncé, avec
  un liseré blanc et une ombre légère, elle se voit sur les parties claires et sombres d'un plan ou
  d'une photo, et n'a la couleur d'aucune ligne, d'aucun profil ni d'aucune voie. Elle est dessinée
  par-dessus les lignes, les points et les disques, et pâlit avec son point ou son disque quand une
  autre ligne est mise en évidence ; le survol montre le texte de celle du dessus, à la même
  distance qu'un clic. À l'étape « Lignes », un point seul a la sienne ; aux étapes « Profils » et
  « Voies », seuls les points des lignes en ont une. Un projet enregistré avant les commentaires
  s'ouvre sans eux.
- **Un point que la détection trouve en plus**, en revenant de la détection, rejoint la ligne la
  plus proche, là où il allonge le moins le trait (la hauteur seule tromperait sur une ligne courbe
  ou sur un détour) ; loin de toutes les lignes, il en commence une nouvelle. Un point retrouvé un
  peu décalé (un autre exemple, un autre redressement) reste le même point, et suit son nouveau
  cadre, sauf s'il a été déplacé à la main. Un point supprimé ou mis de côté le reste, même si la
  détection cesse un temps de le trouver ; seul « Retracer toutes les lignes » l'oublie.

**La mesure** : sur chaque image de `_exemples/` qui a un tracé de référence, `npm test` retrace les
lignes deux fois. À partir des points de la référence, il doit retrouver exactement ses lignes, ses
branches et sa moulinette, sans endroit suspect. À partir des points de la détection, il compte les
liens justes entre deux points voisins d'une ligne, les liens faux et les numéros justes ; il
échoue s'il trouve moins de 90 % des liens ou plus de 5 % de liens faux. Sur les images d'essai,
avec les mêmes exemples que la mesure de la détection, il trouve tous les liens de la référence,
aucun faux, et toutes les lignes bien numérotées ; les endroits qu'il signale sont des points
douteux, et les dégaines que la détection manque.

## Les profils

Un **profil** a un libellé et un angle, entre −90° et 90° : 0° pour un mur vertical, en dessous pour
une dalle, au-dessus pour un dévers. Le premier ajouté prend 0°, les suivants l'angle du plus raide
plus 15°, jusqu'à 90° : sa couleur le distingue aussitôt, en attendant qu'on règle son angle. Dans
la légende et les menus, les profils sont rangés par angle.

- **Les couleurs** suivent l'angle, sans saut : violet à −30° et au-delà (une dalle penche rarement
  plus), bleu à −10°, vert à 0°, orange à 12°, rouge à 45° (où sont la plupart des dévers), rouge
  sombre à 90° (pour qu'un toit se distingue d'un gros dévers). Entre ces repères, les couleurs se
  mélangent comme l'œil les voit (dans l'espace OKLab, où la clarté et la teinte changent
  régulièrement). Trois autres façons ont été essayées : un mélange direct du rouge, du vert et du
  bleu varie moins régulièrement en clarté ; un tour du cercle des teintes donne des couleurs plus
  vives, mais avec des cassures ; une palette arc-en-ciel toute faite est trop claire près de 0°
  pour se voir sur les pans clairs d'un plan. Revers : deux profils d'angles très proches ont des
  couleurs presque pareilles.
- **Les pans** : Quickdrawn prend l'image redressée et coupée au cadre, la réduit à 400 000 pixels
  au plus, et la lisse (la médiane sur 7 pixels, qui efface les traits fins et les prises
  dessinées). Un pan part d'un pixel et gagne de proche en proche les pixels voisins dont la teinte
  diffère de 12 au plus de celle de ce premier pixel (sur la somme des écarts des trois couleurs, de
  0 à 255 chacune) : comparée au premier pixel plutôt qu'au voisin, une teinte qui change peu à peu
  ne fait pas déborder le pan sur le suivant. Les zones plus petites que la moitié d'un carré d'un
  écart de côté sont laissées de côté. La recherche prend 0,1 à 0,2 seconde sur le plan d'essai,
  sans « worker », l'écran figé ce court instant (à revoir si les photos la rendent plus lente) ;
  elle n'est refaite que si le cadre change, ou si elle a échoué.
- **Le pan d'un tronçon** est celui qui couvre la plus grande partie de son trait, s'il en couvre au
  moins un tiers ; sinon, le tronçon est « hors pan », et la sélection d'aucun pan ne le prend. Un
  coin de pan frôlé entre deux dégaines est ainsi laissé de côté.
- **Le disque n'a pas de tronçon** : il montre le numéro de la ligne, et peut être mis n'importe
  où ; ce n'est pas un point de ses chemins. Un fil gris fin le relie au premier point de sa ligne,
  sans profil. Une moulinette faite de son seul relais n'a donc aucun tronçon : son disque et son
  relais ne répondent pas au clic, qui va à ce qu'il y a dessous, et elle n'est pas comptée parmi
  les lignes sans profil. Un jalon placé à son pied lui donne un tronçon, jusqu'au relais.
- **Le tracé le long d'une ligne** : chaque chemin d'une ligne est une suite de points, du bas vers
  le haut. Le tracé va de l'endroit cliqué jusqu'au tronçon de la ligne le plus proche de la souris,
  en suivant un chemin qui passe par les deux : vers le haut ou vers le bas, sur le tronc ou sur une
  branche. Depuis un point, il commence par le tronçon du côté où va la souris. Entrée le fixe comme
  un clic, Échap l'abandonne.
- **Chaque choix est gardé avec les deux bouts de son tronçon** : une ligne corrigée à l'étape
  d'avant garde les choix des tronçons qui restent. L'export ne prend que les tronçons du mur tel
  qu'il est.
- **Au clavier**, quand le menu est ouvert, les touches 1 à 9 choisissent les profils dans l'ordre
  du menu : celles de la rangée des chiffres (sans Maj sur un clavier AZERTY) ou du pavé numérique.
  Une action qui ne change rien (un profil redonné aux tronçons qui l'ont déjà, un libellé retapé à
  l'identique) n'ajoute rien à annuler.

**La mesure** : pour chaque image de `_exemples/` qui a un tracé de référence et un fichier
`<nom>.profiles.json` (la suite des profils de chaque ligne, de bas en haut, comme le site du club
les donne), `npm test` cherche les pans et vérifie que chaque ligne traverse au moins autant de pans
que son profil a de parties : un profil ne peut changer qu'en passant d'un pan à un autre. Il échoue
si moins de 90 % des lignes y arrivent. Une moulinette faite de son seul relais n'a aucun tronçon,
donc rien à mesurer : elle est laissée de côté. Sur le plan d'essai, les tronçons des lignes de
référence se posent sur 17 pans (un seul tronçon est hors pan), et 24 lignes sur 25 y arrivent : la
dernière ne passe que sur deux pans, pour un profil en trois parties ; la moulinette n'est pas
comptée.

## Les voies

- **La lecture de la liste** : Quickdrawn lit le JSON avec son propre lecteur, qui retient la ligne
  de chaque valeur : une erreur est signalée à sa ligne et à sa colonne, avec ce que le format
  attend à cet endroit (« ligne 12 : erreur dans « date » de la voie n° 5. Année et mois : "date":
  "2026-08". »). Un champ que le format n'a pas est refusé de la même façon, avec les champs
  possibles à cet endroit. Le projet garde le texte de la liste telle qu'elle a été chargée, et la
  relit à chaque ouverture.
- **Les longueurs** : chaque chemin d'une ligne est coupé après chacun de ses relais. Une longueur
  qui a les mêmes points sur deux chemins d'une ligne (avant une variante) n'est comptée qu'une
  fois, sous le nom du premier chemin. Deux lignes qui montent par les mêmes points ont chacune
  leur longueur : une voie est sur la longueur de sa ligne.
- **Les noms des longueurs et des relais, et le rattachement** suivent les règles de
  `format-voies.md` (« Les noms des longueurs ») et de `format-plan.md` (« Les noms des relais »,
  « Retrouver la longueur d'une voie ») : une voie trouve sa longueur par son nom. Les noms sont
  recalculés d'après les lignes chaque fois qu'on les regarde ; le projet garde, avec la liste, ceux
  des longueurs du moment où elle a été chargée, avec leur ligne, leur départ (le pied ou un relais)
  et leur relais, pour signaler un nom qui ne désigne plus la même longueur : un point ajouté ou
  retiré en chemin ne la change pas. Les noms de tous les relais sont écrits sur le plan, au-dessus de
  leur relais, aux étapes « Lignes » et « Voies », celui du haut d'une ligne aussi (le numéro de son
  disque) : une consigne peut citer n'importe lequel (demandé le 07/12/2026) ; ceux des
  longueurs aux deux étapes aussi, en italique, au milieu de leurs traits, à leur droite, sauf quand
  c'est le numéro de la ligne ou le nom du relais où elles finissent. Les longueurs de deux lignes
  qui ont les mêmes points ont leurs noms écrits ensemble (« 4.2, 5.2 »). À l'étape « Voies », le
  nom commence là où irait un trait de plus ; à l'étape « Lignes », à 4 pixels de l'écran des cadres
  des dégaines et des traits dessinés à côté des points.
- **Côte à côte, tronçon par tronçon** : là où le nombre de voies change (une branche qui part), le
  trait se décale d'un cran au point, s'il ne peut pas tourner en un angle proche du point. Les
  traits des longueurs qui partent du pied partent du disque de leur ligne, par un fil jusqu'au
  premier point de leur longueur, où ils sont côte à côte comme sur un tronçon ; ce fil n'a pas de
  profil. Ceux d'une longueur qui part d'un relais intermédiaire partent du relais.
- **Le dessin** : un trait de la couleur de la voie, un peu transparent, sur un liseré sombre plus
  large. Sous les voies, les chemins des lignes en trait gris fin montrent ceux qu'une voie peut
  prendre ; par-dessus le bout des traits, les relais sont des losanges gris.
- **La taille des traits** : le site dessine avec des traits larges de 4,5 et espacés de 5,5, sur un
  plan où deux disques voisins sont à 52 pixels l'un de l'autre (l'écart habituel, la médiane).
  Quickdrawn mesure cet écart sur le mur et en déduit l'échelle des traits ; ils sont un peu plus
  fins que sur le site (3,5, avec le même liseré de 0,9 de chaque côté) et séparés par un léger vide
  (2) : ils sont espacés de 7,3 à l'échelle du site.
- **La taille des disques** suit les proportions du site (un disque de rayon 19 pour un centre de
  12,5 et un numéro de 16), à l'échelle du mur, mais leur centre blanc n'a jamais plus à l'écran
  que le rayon des disques des autres étapes, 11 pixels : l'anneau des couleurs a alors un rayon
  d'environ 16,7 pixels, et le numéro environ 14 pixels de haut. Quand les traits d'une ligne
  s'écartent de plus que le rayon de son disque, moins la moitié de leur liseré, leurs départs se
  resserrent vers son centre, tous dans la même proportion, sur le fil qui part du disque.
- **Les chevauchements** : deux tronçons qui n'ont ni point ni voie en commun, plus proches que la
  moitié de leurs largeurs, ou deux disques dont les anneaux de couleurs se touchent à l'échelle du
  mur, aux proportions du site (un rayon de 19 pour un écart de 52 entre les disques). Avec la liste
  du club sur les lignes du tracé de référence, il n'y en a aucun ; à 150 %, les disques de 16
  paires de lignes voisines sur 25 se toucheraient.
- **Le modèle de fichier** range les chemins d'une ligne de gauche à droite d'après la direction
  qu'ils prennent là où ils se séparent, et écrit leurs longueurs du bas vers le haut, chacune une
  fois. Chaque couleur, consigne de ligne et voie y est sur une ligne de texte, pour
  copier une voie d'un coup.

## L'enregistrement des projets

Un projet, c'est une image et tout le travail fait dessus : le recadrage, les exemples, la
sensibilité et les décisions de la détection, les lignes et leurs corrections (et si elles suivent
le cadre et la détection actuels), les profils, les voies, et l'étape affichée.

- **Dans le navigateur** : Quickdrawn enregistre le projet ouvert une demi-seconde après chaque
  changement, et tout de suite quand on quitte l'onglet ou qu'on ouvre un autre fichier. Un projet
  rouvert sans rien y changer garde sa date. « Reprendre » rouvre un projet à l'étape où on l'a
  laissé ; « Supprimer » l'efface après confirmation. Le navigateur range ces données par site (le
  début de l'adresse, jusqu'au premier « / » après le nom) : les projets de `npm run dev`
  (`http://localhost:5173`) ne se voient pas sur GitHub Pages, ni l'inverse. Pour passer de l'un à
  l'autre, télécharger le projet, puis l'ouvrir de l'autre côté. Sur GitHub Pages, le site est
  `https://nclro.github.io`, commun à toutes les pages publiées par ce compte GitHub : chacune
  pourrait lire les projets enregistrés par Quickdrawn dans ce navigateur. Ce compte ne doit donc
  publier sur GitHub Pages que des pages dont on est sûr.
- **Dans un fichier** : « Télécharger le projet », en haut, produit un fichier `.quickdrawn` qui
  porte le nom de l'image (`plan-p3.quickdrawn` pour la page 3 d'un PDF). On le rouvre comme une
  image, depuis l'écran de départ ; il devient alors un nouveau projet du navigateur, même si ce
  projet y est déjà : les dates les distinguent.
- **Le format** : un texte JSON, avec des noms en anglais comme le code. Il commence par le nom du
  format (`quickdrawn-project`) et son numéro de version, puis le travail, et finit par l'image,
  telle qu'elle a été ouverte, écrite en base64 : le fichier pèse un tiers de plus que l'image.
  L'image n'est écrite qu'une fois dans le navigateur, le reste après chaque changement. Le format
  est en version 1 : le 06/12/2026, il est reparti de zéro, sans tenir compte des changements faits
  pendant le développement, et les projets enregistrés avant ne s'ouvrent plus.
- **La lecture vérifie chaque valeur**, pour un fichier comme pour un projet du navigateur : un
  fichier abîmé est refusé avec l'endroit de la valeur fausse (`wall.points[3].centre.x`), et un
  projet d'une version plus récente demande de mettre Quickdrawn à jour.

## L'export

- **« Exporter les fichiers »**, en haut, à côté de « Télécharger le projet », télécharge l'archive
  au nom de l'image (`grand-mur.zip`). Quickdrawn l'écrit lui-même, sans compression (l'image l'est
  déjà) et sans outil en plus.
- **Les numéros des points et des profils** sont donnés à l'export, de 1 à leur nombre : ils ne
  durent que le temps d'un export. Les commentaires y sont, sur les lignes et sur leurs points, dans
  un champ `comment` qui n'est écrit que quand il y en a un : le plan d'un mur sans commentaire est
  le même qu'avant eux. Dans le plan, chaque profil, chaque ligne et chaque point est sur
  une ligne de texte, pour comparer deux exports ligne à ligne.
- **L'image** est l'image d'origine, recadrée et redressée, en pleine largeur, en WebP de qualité
  85 % : environ 410 Ko pour le plan d'essai, de 3788 pixels de large.
- **Le message qui refuse l'export** suit les corrections : il change avec ce qui bloque encore, et
  disparaît dès que plus rien ne bloque, sans qu'il faille cliquer de nouveau. Il renvoie à l'étape
  « Lignes » pour une erreur des lignes, aux alertes de l'étape « Voies » pour une erreur de la
  liste. Il s'affiche à part des autres messages, qui ne l'effacent pas.
- **Des lignes à jour** : le bouton est à toutes les étapes, mais seule l'étape « Lignes » adapte les
  lignes au cadre et à la détection, dès qu'on l'ouvre. Les étapes « Profils » et « Voies » montrent
  les lignes telles qu'elles étaient au dernier passage à l'étape « Lignes ». Revenir au même cadre
  ou à la même détection (avec « Annuler ») rend l'export de nouveau possible. À l'inverse, annuler
  à l'étape « Lignes » la mise à jour qu'elle vient de faire rend l'export de nouveau refusé : elle
  la refait quand on y revient. Une annulation qui remet des lignes que la détection actuelle
  laisserait telles quelles les garde à jour. Tant que l'étape n'a pas lu les points de la
  détection (le temps de les lire, ou après un échec), une annulation marque les lignes « pas à
  jour » : la lecture finie, elle les remet à jour ; après un échec, il faut quitter l'étape et y
  revenir. Le projet garde si ses lignes sont à jour.

## D'où il vient

Le site du club a déjà une page de topo qui affiche le plan de son mur avec ses lignes de voies. Le
tracé de ces lignes est fait par un outil du site :

- il repère les dégaines comme de petites taches sombres, plus hautes que larges ;
- mais les relais, les pieds de ligne et les points de passage des lignes courbes sont donnés à la
  main dans un fichier de réglages ;
- les erreurs (un bord de panneau pris pour une dégaine) se corrigent en donnant les dégaines à la
  main, en coordonnées de pixels, dans ce même fichier.

Quickdrawn va plus loin : il trouve aussi les relais tout seul, marche sur le plan d'une autre
salle, et le tracé se retouche en cliquant sur l'image plutôt qu'en écrivant des coordonnées.
