# Besoins

Ce que doit faire Quickdrawn, et pourquoi. Les décisions ont été prises du 04 au 06/12/2026 ;
l'historique de leurs changements est dans git. Le fonctionnement en détail (méthodes, réglages,
mesures) et l'avancement sont dans `projet.md`, les fichiers que Quickdrawn lit et écrit dans
`format-voies.md` et `format-plan.md`. Ce qui reste à décider est à la fin, dans « Questions
ouvertes ».

## Le but

À partir d'une image d'un mur d'escalade, plan ou photo, repérer les dégaines et les relais de la
manière la plus automatique possible, tracer les lignes et le chemin de chaque voie, puis exporter
le tout pour le site du club.

- **Le plus de formats d'image possible**, PDF compris.
- **Réutilisable** : servir à n'importe quelle salle ; rien de propre à une salle dans le code.
- **À chaque renouvellement des voies** : les lignes ne changent presque jamais, les voies tous les
  quelques mois. On rouvre le projet du mur, on charge la nouvelle liste des voies, on regarde les
  alertes et les voies sur le plan, puis on exporte.
- **Sur ordinateur** : Quickdrawn est un outil de préparation. C'est le site du club qui affiche le
  résultat sur téléphone.
- **Dans le navigateur** : tout s'y fait, une fois Quickdrawn ouvert ; rien n'est envoyé sur internet,
  ni l'image, ni la liste des voies, ni le projet. Un plan de constructeur peut être confidentiel,
  une photo peut montrer des personnes.

## Le vocabulaire

Le code est en anglais. Les mots retenus pour chaque notion :

| Français | Anglais (code) | Sens |
|---|---|---|
| mur | wall | ce que montre l'image |
| ligne | line | une colonne de dégaines, jusqu'au relais, repérée par son disque ; elle porte une ou plusieurs voies |
| voie | route | un itinéraire d'escalade sur une ligne (cotation, couleur, ouvreur…) |
| dégaine | quickdraw | un point d'assurage le long de la ligne |
| relais | anchor | le point où finit une longueur : en haut de la ligne, ou entre deux longueurs d'une grande voie (un relais intermédiaire) |
| jalon | waypoint | un point par où passe le trait des voies, là où il n'y a pas de dégaine |
| disque | disc | le repère numéroté de la ligne, posé sous elle ou ailleurs ; il n'est sur aucun de ses chemins |
| branche | branch | le chemin d'une ligne vers un deuxième relais |
| chemin | path | la suite de points que suit une voie, de son premier point (dégaine, jalon, ou le relais seul d'une moulinette) à son relais du haut |
| longueur | pitch | la part d'un chemin entre deux arrêts : du pied au premier relais, puis d'un relais au suivant ; en salle, tout le chemin |
| grande voie | multi-pitch line | une ligne de plusieurs longueurs, avec des relais intermédiaires |
| cotation | grade | la difficulté d'une voie (« 6a+ ») |
| couleur | color | la couleur des prises d'une voie |
| ouvreur | setter | celui qui a ouvert la voie |
| consigne | instruction | une règle à suivre sur une voie ou une ligne (« Sans colo ») |
| moulinette | top-rope line | une ligne sans dégaine : un relais, un disque, et parfois des jalons |
| profil | profile | l'inclinaison du mur sur une portion de ligne |
| dalle, vertical, dévers, dévers+ | slab, vertical, overhang, steep overhang | les profils |
| recadrage | crop | la partie de l'image qu'on garde |
| sensibilité | sensitivity | le réglage qui décide à partir de quand un point ressemble assez à un exemple |

## Ce qu'on décrit

- Une **ligne** monte de dégaine en dégaine et finit sur un **relais**. Elle porte une ou plusieurs
  **voies**. Son **disque**, le repère numéroté au pied du mur, montre son numéro.
- Le **disque** n'est pas cherché dans l'image : il est posé automatiquement sous la dégaine la plus
  basse, comme sur le site, et se déplace à la main. Ce n'est qu'un repère pour l'affichage, pas le
  départ des voies : on peut le mettre n'importe où, il n'est sur aucun chemin et n'a pas de profil.
  Les traits des voies partent quand même de lui, par un fil jusqu'au premier point de leur chemin.
- Une **moulinette** est une ligne sans dégaine : un relais et un disque, et parfois des jalons.
  Ses voies sont dessinées en tirets, en ligne droite ou par ses jalons. Si une branche part d'elle
  par une dégaine, les voies de cette branche sont en trait plein : chaque voie suit la règle de
  son chemin.
- Un **jalon** est un point par où passe le trait des voies, là où il n'y a pas de dégaine : pour
  suivre une ligne qui tourne entre deux dégaines, ou tracer une moulinette qui ne monte pas droit.
  Il se place à la main sur la ligne, comme une dégaine. Le site ne le dessine pas : il y fait
  passer le trait.
- Une ligne peut avoir plusieurs **chemins**, chacun une suite de points jusqu'à un relais. Le
  premier, le chemin principal, finit au relais de la ligne. Les autres sont :
  - une **branche** : des voies de la ligne finissent sur un relais voisin, par quelques dégaines à
    elles (la ligne 24 et son relais 24b) ;
  - un **détour** : une voie passe par les dégaines de la ligne voisine et finit à son relais (un
    cas réel dans la salle du club). Le détour est un chemin de la ligne d'où part la voie, plutôt
    qu'une nouvelle ligne « 5a » : le numéro et le disque restent ceux du mur, et le disque montre
    toutes les voies qui en partent.
- Une **grande voie** est une ligne dont les chemins passent par des **relais intermédiaires** :
  elle se grimpe en plusieurs **longueurs**, du pied au premier relais, puis de relais en relais.
  C'est toujours une seule ligne, avec un disque à son pied. Une branche qui part d'un relais
  intermédiaire est une **variante** de la longueur suivante (la ligne 6 de l'exemple publié finit
  au relais 6, ou au relais 6b). Deux grandes voies peuvent partager une **section** : la ligne 5
  rejoint le premier relais de la ligne 4, monte avec elle jusqu'à son relais, puis continue. Cette
  section est une longueur de chacune (4.2 et 5.2), avec les mêmes points et les mêmes profils.
- Les lignes sont **numérotées de gauche à droite à partir de 1**, comme dans la salle du club. Le
  sens et le premier numéro (27 pour un deuxième mur qui suit) se règlent sur les disques.
- Le **profil** (dalle, vertical, dévers…) appartient au mur, pas à la voie : chaque ligne est
  découpée en **tronçons**, d'un point au suivant, et chaque tronçon a son profil ; du disque au
  premier point, il n'y en a pas. Une voie en hérite le long de son chemin, branche ou détour
  compris, et peut changer de profil en montant (dévers – vertical – dévers+). Un jalon coupe la
  ligne en tronçons comme une dégaine : le profil peut y changer. Dans la salle du club, les voies
  d'une ligne ont toujours le même profil.
- **Les profils sont propres à chaque mur** : une salle en a un seul, une autre cinq. Chacun a un
  libellé, dans la langue de la salle, et un angle (sur le site : dalle −18°, vertical 0°,
  dévers 16°, dévers+ 42°). L'angle sert au petit dessin du profil et à ranger les profils du moins
  raide au plus raide (le filtre « profil max » du site). Au départ, un mur n'a aucun profil : on
  les ajoute au fur et à mesure qu'on les rencontre (« toit », 80°).

**Trois niveaux**, qui changent à des rythmes différents :

| Niveau | Contenu | Change… |
|---|---|---|
| 1. points fixes | les disques, les dégaines, les jalons, les relais, chacun enregistré une seule fois | presque jamais |
| 2. lignes | numéro, disque, et un ou plusieurs chemins : les dégaines, les jalons et les relais intermédiaires du bas vers le haut, puis le relais du haut | rarement |
| 3. voies | chargées depuis la liste des voies, puis rattachées à leur longueur | tous les quelques mois |

Par exemple (les dégaines de la ligne 24 sont D1 à D8, du bas vers le haut, celles de sa branche E1
à E3) :

```
ligne 5  — disque 5
  chemin principal : A1 A2 A3 A4 A5 → R5
  détour           : A1 A2 A3 B4 B5 → R6     (B4, B5 : dégaines de la ligne 6)
ligne 24 — disque 24
  chemin principal : D1 D2 D3 D4 D5 D6 D7 D8 → R24
  branche          : D1 D2 D3 D4 D5 E1 E2 E3 → R24b
ligne 26 — disque 26  (moulinette)
  chemin principal : (aucune dégaine) → R26
ligne 30 — disque 30  (grande voie de deux longueurs, R30-1 entre les deux)
  chemin principal : F1 F2 F3 F4 R30-1 F5 F6 F7 → R30
```

Chaque point est enregistré une seule fois, avec son genre, sa place et son origine (trouvé par la
détection ou placé à la main) ; les chemins renvoient aux points sans les recopier. Un point peut
donc servir à plusieurs lignes, et le déplacer ou le supprimer les change toutes : B4 appartient à
la ligne 6 et au détour de la ligne 5. Ce qui a été réglé à la main (un disque déplacé, un numéro
changé, une dégaine rattachée à une autre ligne) est noté comme tel, pour que le tracé automatique
ne le défasse pas.

## Les voies

**La liste des voies dit tout, Quickdrawn vérifie.** L'utilisateur écrit la liste des voies de
chaque mur, un fichier JSON au format de `format-voies.md`, avec tout ce que donne le CSV
actuel du site (que `tools/csv_to_routes.py` convertit). Une fois les lignes tracées, les noms de
leurs longueurs sont connus : la liste les reprend, et la charger ne sert qu'à la vérifier et à
montrer les voies sur le plan. Rien ne se règle voie par voie dans Quickdrawn : pour changer
une voie, on change la liste, puis on la charge de nouveau.

- **La liste donne les voies longueur par longueur** : chaque voie donne le nom de sa longueur
  (« 24 », « 24b », « 21.2 »). Une voie d'une salle n'a qu'une longueur, que le nom de sa ligne,
  ou de sa branche (« 24b », le nom du relais où elle finit, que le site affiche déjà : « Relais
  24b »), désigne. Une grande voie est dans la liste une fois par longueur, de la même couleur, avec
  la cotation de chacune ; sa cotation d'ensemble est celle de sa ligne, dans la partie `lines`.
  Une voie peut s'arrêter à un relais intermédiaire. Une section commune à deux grandes voies est
  une longueur de chacune : chaque voie y est décrite sur la longueur de sa ligne (« 4.2 » et
  « 5.2 »). Le plan exporté décrit les lignes par les mêmes longueurs : le site rapproche les deux
  fichiers par les noms, comme une fusion.
- **Les longueurs et les relais sont nommés automatiquement**, d'après les lignes : une ligne
  d'une longueur porte son numéro (24), une branche le nom de son relais (24b), les longueurs d'une
  grande voie leur rang (21.1, 21.2), celles d'une variante le nom de la variante (6b.2) ; le relais
  d'une ligne porte son numéro, celui d'une branche une lettre, un relais intermédiaire son rang
  (21-1), un relais au pied le rang 0 (21-0). Aux étapes « Lignes » et « Voies », le nom de chaque
  relais est écrit au-dessus de lui, et celui d'une longueur à droite de ses traits, à mi-hauteur,
  quand le plan ne le montre pas déjà (demandé le 07/12/2026 pour l'étape « Lignes »). Une
  correction des lignes peut changer des noms : le projet retient ceux du moment où la liste est
  chargée, et un nom qui ne désigne plus la même longueur est une erreur,
  qui donne son nouveau nom. C'est plus simple que de figer les noms une fois donnés, qu'il faudrait
  tenir à jour à chaque correction des lignes. Les règles exactes sont dans `format-voies.md`.
- **Une voie est reconnue par sa longueur et sa couleur** : une seule voie d'une couleur sur une
  longueur, comme sur le site.
- **La couleur** est un nom de la palette du mur (« rouge »), un code (« #d22027 »), ou deux couleurs
  pour une voie bicolore (`["noir", "blanc"]`, affichée « noir et blanc »). Chaque salle a sa
  palette (nom → code), écrite dans la liste. Une couleur donnée par son seul code, absente de la
  palette, est signalée pour qu'on l'y ajoute avec son nom, que le site affichera.
- **La date** s'écrit `2026-08` (année et mois) : sans ambiguïté, et facile à trier.
- **Les consignes** d'une voie vont avec la voie, sur sa longueur ; celles de toute une ligne
  (« Laissez la moulinette ») vont avec la ligne, dans la partie `lines` de la liste.
- **Pas de profil dans la liste** : il vient des tronçons de la ligne.
- Les noms des champs sont en anglais, comme le code ; Quickdrawn affiche des libellés en français.

**Le dessin des voies**, comme sur le site :

- **côte à côte, tronçon par tronçon** : sur chaque tronçon, les traits sont centrés sur le nombre
  de voies qui y passent, toutes lignes confondues (le détour de la ligne 5 partage les tronçons
  B4–B5 avec les voies de la ligne 6). Le site calcule aujourd'hui le décalage une fois pour toute
  la ligne : sur une branche, les voies restent décentrées ;
- **dans l'ordre de la liste** sur une ligne, de gauche à droite, quelle que soit leur cotation : le
  site les range par cotation, mais les traits d'une branche croisent alors les autres là où elle
  part. C'est aussi l'ordre des couleurs autour du disque, en partant du haut, pour les voies qui
  partent du pied. Celles d'une longueur qui part d'un relais intermédiaire partent du relais ;
- un trait à la couleur de la voie, avec un liseré sombre ; une voie bicolore en tirets qui
  alternent ses deux couleurs, et sa part de l'anneau du disque coupée en deux ; les voies d'une
  moulinette en tirets séparés par des vides ;
- **des traits à l'échelle du mur**, calculée d'après l'écart entre deux disques voisins, qui
  retombe sur celle du site pour le mur du club : des traits de taille fixe ne tiendraient pas côte
  à côte entre deux lignes sur l'image d'un autre mur, plus grande ou aux lignes plus serrées. Cette
  échelle n'est pas exportée : le site mesure lui-même cet écart ;
- **des disques à l'échelle du mur, mais jamais plus grands à l'écran qu'aux autres étapes** : à
  l'échelle du mur, un disque fait les trois quarts de l'écart entre deux lignes, ce qui passe sur
  le plan d'un mur entier, mais cache le pied du mur sur une photo prise de près ; à une taille
  fixe à l'écran, les disques voisins se recouvriraient quand on voit tout le mur. Quand les traits
  d'une ligne sont plus larges que son disque (en zoomant), leurs départs se resserrent vers son
  centre, pour partir de sous le disque. L'extension du site devra faire de même. Les
  chevauchements des disques se vérifient à l'échelle du mur, aux proportions du site ;
- **des traits un peu plus fins que sur le site, séparés par un léger vide**, là où le site fait se
  chevaucher leurs liserés : l'extension du site devra dessiner de même.

**L'extension du site sera adaptée** pour lire l'export de Quickdrawn : c'est elle qui dessine les
voies sur le plan, d'après les lignes. Quickdrawn n'exporte pas aux formats actuels du site.

## Les étapes

**Annuler et rétablir, à chaque étape.** Chaque étape a son historique : on annule toujours ce
qu'on voit, et revenir à une étape précédente ne défait rien de la suivante. Ctrl+Z annule, Ctrl+Y
ou Ctrl+Maj+Z rétablit, et les boutons « Annuler » et « Rétablir » ouvrent la barre d'outils de
chaque étape ; dans un champ où l'on écrit (un commentaire, un numéro), Ctrl+Z annule la frappe,
comme partout. Un geste continu compte pour une seule action (glisser un curseur, tirer un bord du
cadre) ; le zoom et la place de la vue ne s'annulent pas. Chaque étape garde ses 100 dernières
actions, tant que l'image reste ouverte : l'historique n'est pas enregistré avec le projet.

**Les mêmes gestes d'une étape à l'autre** : la molette zoome autour du pointeur, glisser déplace le
plan, un clic ouvre un menu de ce qu'on peut faire à cet endroit. Pas de clic droit : un menu au
clic se découvre tout seul, et le clic droit est malcommode sur un pavé tactile. Le menu s'ouvre à
droite de ce qu'on a cliqué (à gauche contre le bord de l'image) : la ligne cliquée, qui monte et
descend, reste visible. Les étapes se suivent dans des onglets.

**L'aide de chaque étape** s'ouvre avec le bouton « Aide », en haut : une ligne courte par geste,
par-dessus le haut de l'étape, sans prendre de place sous l'image. Elle ne redit pas ce que les
menus montrent, et renvoie à la documentation pour le détail (raccourcie le 07/12/2026).

### 1. Ouverture du fichier

- Les images que lisent les navigateurs (JPEG, PNG, WebP, AVIF, GIF, BMP) et le PDF. Le HEIC (photos
  d'iPhone) et le TIFF demandent un module en plus, chargé seulement quand il sert.
- Un fichier à plusieurs images (les pages d'un PDF) montre une vignette par page, et on choisit
  celle à traiter. Un projet = une image = un mur : pour une autre page, on ouvre un autre projet.
- D'une page de PDF qui contient une grande image, comme un plan de constructeur, on prend cette
  image telle quelle, à sa pleine résolution, souvent bien plus fine que la page, sans cadre ni
  cartouche ; sinon (un plan dessiné en traits), on dessine la page. La pleine résolution sert à
  la détection.
- On ouvre aussi un projet Quickdrawn (`.quickdrawn`), pour reprendre son travail, ou un `plan.json`
  du site avec son image, pour repartir du tracé du site sans refaire la détection : ses dégaines,
  ses lignes et ses branches deviendraient des points, des lignes et des chemins.

### 2. Recadrage

- On ne garde que la partie de l'image qui montre le mur. Le cadre est un réglage, qu'on peut
  élargir plus tard : l'image d'origine n'est jamais modifiée. La détection ne cherche que dans le
  cadre, et l'image exportée y est coupée, donc plus légère.
- On tourne l'image par quarts de tour (une photo enregistrée couchée) et on la redresse de quelques
  degrés (un mur pris de travers), ce qui aide la détection. Pas de correction de la perspective
  pour l'instant : plus complexe, et elle déformerait le plan.

### 3. Réglage de la détection par l'exemple

- On entoure quelques dégaines et relais comme exemples ; Quickdrawn cherche dans l'image tout ce qui
  leur ressemble. Rien n'est écrit en dur sur l'allure d'une dégaine : la même méthode sert pour
  les plans de tous les constructeurs et pour les photos.
- On choisit Relais ou Dégaine (Relais au départ) : seuls les points et les exemples du genre choisi
  répondent aux clics. Maj + glisser entoure un point, et un menu propose de l'ajouter seul, ou de
  l'ajouter comme exemple et de chercher les semblables.
- **La sensibilité**, un curseur par genre, décide à partir de quelle ressemblance un point est
  gardé. La comparaison, longue, se fait une fois, en arrière-plan ; le curseur ne fait que trier,
  et le résultat est immédiat. Les compteurs changent en direct (« 207 dégaines, 27 relais »), et
  les points gardés de justesse, douteux, sont en orange : ce sont eux qu'il faut regarder.
- **On décide point par point** : valider un point douteux (ou tous ceux de son genre d'un coup),
  rendre douteux un point sûr, retirer un point (un bord de panneau, une prise sombre, une corde),
  et lui seul, ou le remettre ; retirer un exemple. Ces décisions tiennent après une nouvelle
  recherche. Pas de contre-exemples, qui retireraient aussi tous les points semblables : un clic
  qui retire plusieurs points à la fois surprend.
- **Pas besoin de tout trouver** : ce qui manque s'ajoute d'un clic à l'étape des lignes.
- **Reprendre les réglages d'un autre projet** du navigateur, ses exemples et ses sensibilités, pour
  une nouvelle image du même mur ou d'un mur de la même salle. Cela ne marche bien qu'entre images
  qui se ressemblent.
- **Plus tard, si ce n'est pas trop complexe** : lire des lignes déjà dessinées sur un plan, comme
  les pointillés d'un modèle 3D de salle.

### 4. Lignes

L'étape reçoit les relais et les dégaines trouvés par la détection, une partie seulement, trace les
lignes, puis on corrige tout au clic. Le tracé automatique fait ce qui se fait aujourd'hui à la
main pour le site :

1. relier les dégaines en colonnes, de bas en haut, en suivant la direction de la colonne, pour les
   lignes courbes ;
2. rattacher chaque relais à la colonne qui monte vers lui ; un relais sans colonne devient une
   moulinette. Une colonne sans relais prend sa dégaine du haut pour relais si elle est à la hauteur
   des autres relais (certains relais sont faits de deux dégaines) ; sinon, un relais douteux lui est
   proposé, à valider ;
3. repérer les branches : une colonne qui commence haut, avec son relais, devient un chemin de la
   ligne d'en dessous ;
4. garder les points douteux alignés avec d'autres ;
5. numéroter les lignes de gauche à droite et poser leurs disques, écartés s'ils se touchent.

**Les corrections**, d'un clic sur ce qu'on veut changer :

- sur le vide : ajouter une dégaine (en premier : D ou Entrée), un jalon (J) ou un relais (R) ;
- sur une dégaine, un relais ou un jalon : le glisser pour le déplacer (sa ligne suit), le changer
  de genre, le rattacher à une autre ligne, le supprimer (sa ligne relie ses voisins), relier à
  partir de lui (plus bas). Une dégaine ou un jalon changé en relais au milieu d'une ligne en fait
  un relais intermédiaire : la ligne continue au-dessus, une longueur de plus ; changé de nouveau
  en dégaine, il rejoint les deux longueurs. Seul un point d'une ligne devient un jalon : un jalon
  sans ligne est supprimé. Un relais sans ligne peut devenir une moulinette ;
- sur un point mis de côté par le tracé (en gris pointillé) : le garder ;
- sur un trait : ajouter une dégaine (une dégaine manquée est souvent sur le trait, qui passe tout
  droit), un jalon (pour faire tourner le trait) ou un relais (entre deux longueurs d'une grande
  voie), couper la ligne, supprimer un chemin en plus ;
- sur un disque : changer le numéro, supprimer la ligne, remettre le disque à sa place. Un disque
  glissé propose d'aligner les autres sur lui. Une colonne coupée en deux se recolle en reliant
  (plus bas) le haut de sa partie du bas aux points de celle du haut ;
- sur une dégaine, un relais, un jalon ou un disque : écrire un commentaire (« Maillon usé »), en
  bas du menu, au-dessus de « Fermer ». Celui d'un disque vaut pour sa ligne ; une ligne sans
  disque le montre dans le menu de ses traits.

Ce qu'on clique met sa ligne en évidence : elle passe par-dessus les autres, qui pâlissent, et ses
points se prennent avant les leurs, là où les lignes se serrent.

**« Relier à partir d'ici », un seul geste pour tout relier** : depuis un point, un clic sur chaque
point suivant, dans l'ordre, et chacun est relié au précédent. Là où la détection n'a rien trouvé,
un clic dans le vide ajoute le point et le relie : créer et relier se mélangent dans un même geste.
Depuis le haut d'une ligne sans relais, la ligne continue ; depuis le milieu d'une ligne, un
nouveau chemin part : une branche ou un détour. Un clic sur un relais finit toujours le chemin.
Depuis un relais, le premier point cliqué décide du sens :

- **au-dessus**, on monte : la ligne qui finit au relais continue jusqu'au relais suivant, une
  longueur de plus ; depuis un relais intermédiaire, un nouveau chemin part, une variante ;
- **en dessous**, on descend de dégaine en dégaine. Une moulinette qui ne monte pas droit se trace
  ainsi : depuis son relais, on ajoute des jalons en descendant. Un point d'une autre ligne y
  raccroche le tracé, et termine : une dégaine, un jalon, ou un relais où finit une ligne ou entre
  deux longueurs (une variante tracée depuis son propre relais rejoint ainsi la grande voie).

Une ligne que le chemin reprend entière cesse d'être une ligne (une branche prise pour une ligne).
Retour arrière défait le dernier lien, Échap arrête. On ne devine jamais la ligne d'un point d'après
un clic fait avant le geste : un clic pour regarder une dégaine, puis un ajout ailleurs, les
relieraient sans qu'on le voie.

Ce qui a été décidé :

- **Une correction ne change que les lignes qu'elle touche.** Le tracé automatique ne défait jamais
  une correction, sauf si on demande « Retracer toutes les lignes ».
- **Pas de fusion de lignes** (décidé le 07/12/2026) : « Relier à partir d'ici » fait la même chose,
  point par point ; une colonne coupée en deux se recolle ainsi.
- **Le tracé automatique ne fait pas de grande voie** (décidé le 07/12/2026) : il arrête une colonne
  à son relais, et ne relie pas la colonne qui repart au-dessus. Les relais intermédiaires se
  mettent à la main. À revoir sur la photo d'une vraie grande voie.
- **Une dégaine ajoutée hors d'un trait reste seule**, même à côté d'une ligne : là où les lignes se
  serrent, la plus proche serait une devinette, souvent fausse. On la relie ensuite. Un point que
  la détection trouve en plus, en revanche, rejoint la ligne la plus proche. Il en va de même pour
  un jalon.
- **Un jalon ne compte pas comme une dégaine** : il n'entre pas dans l'écart habituel entre deux
  dégaines, qui donne l'échelle du mur ; un grand écart entre deux dégaines est signalé même si un
  jalon les sépare, car il ne remplace pas une dégaine manquée ; une ligne faite d'un relais et de
  jalons reste une moulinette. La détection ne cherche pas les jalons : on les place à la main, et
  « Retracer toutes les lignes » les perd, comme toute correction. Un jalon laissé sans ligne (son
  chemin supprimé) est supprimé : il ne sert qu'à faire passer un trait.
- **Pas de disque ajouté à la main** : chaque ligne a exactement un disque, posé automatiquement, qui
  n'apparaît que lorsqu'elle monte à un relais (un relais proposé compte). Un disque ajouté à part
  pourrait laisser un disque sans ligne, ou une ligne avec deux disques.
- **La numérotation se fait ici**, sur les disques. Changer le numéro du premier ou du dernier disque
  de la rangée propose de renuméroter les autres à partir de lui (27 à gauche donne 28, 29… vers la
  droite). Les lignes sans disque ont un numéro qui ne se voit pas, pris après ceux de la rangée.
- **Un commentaire se voit sans gêner les lignes** : un point ou un disque commenté porte une bulle
  sombre en haut à droite, ici (même sur un point qui n'est sur aucune ligne) et aux étapes
  « Profils » et « Voies ». Elle garde la même taille à l'écran à tous les zooms, assez grande pour
  se voir sur le mur entier, assez petite pour ne pas cacher les lignes voisines ; le texte n'est
  pas écrit sur le plan. Le survol le montre (ses trois premières lignes), à chacune de ces étapes ;
  le menu de l'étape « Lignes », en entier. Le commentaire suit son point quand il change de genre,
  de ligne ou de place, et disparaît avec lui. Celui d'une ligne suit son disque : une ligne coupée
  le donne à la partie du haut ; une ligne reprise entière par un chemin et celle qui la reprend
  gardent les deux (une seule fois s'ils sont pareils). Il est gardé
  avec le projet, et exporté pour le site, avec sa ligne ou son point (un point qu'aucune ligne
  n'utilise ne l'est pas, ni son commentaire). « Retracer toutes les lignes » le perd, comme toute
  correction.
- **Les endroits suspects sont signalés** et montrés un par un (« Il reste 15 endroits à
  corriger ») : une ligne sans relais, un grand écart entre deux points (sans doute une dégaine
  manquée), une ligne très courte, un point douteux, deux lignes du même numéro. L'outil du site
  ne dit rien quand une dégaine manque : la ligne passe tout droit. Un grand écart ou une ligne
  courte jugés justes ne sont plus signalés ; s'il en reste d'autres du même genre, l'outil propose
  de les écarter aussi, d'un coup (un mur aux dégaines espacées a beaucoup de grands écarts justes).
  Une ligne sans relais et deux lignes du même numéro sont des erreurs, qui bloquent l'export.
- **En revenant de la détection**, les lignes s'adaptent aux points trouvés en plus ou retirés, sans
  défaire les corrections.
- **Le dessin** : six couleurs de ligne en alternance, de gauche à droite (bleu, framboise,
  sarcelle, violet, vert, magenta), d'une même palette : même clarté, aussi vives que chaque teinte
  le permet. Elles sont assez foncées pour ressortir sur les pans clairs d'un plan et porter le
  numéro blanc des disques, et deux voisines n'ont jamais des teintes proches. Sur une photo, où les
  prises sont de toutes les couleurs, un liseré blanc sous les traits et autour des disques les
  détache. L'orange reste aux points douteux et aux endroits suspects, le gris aux points sans
  ligne. Une dégaine est un cadre fin, un relais un losange, qu'on reconnaît même quand tout le mur
  est affiché ; pas de rond pour les relais, ce sont les disques. Un jalon est un petit rond plein,
  de la même taille à l'écran à tous les zooms : rien sur le mur ne lui donne de taille. Les tracés
  qui passent entre les deux mêmes points se dessinent côte à côte, jamais l'un sur l'autre : le
  premier sur les points, les autres du côté où est leur ligne (la ligne 5 de l'exemple, qui monte
  avec la ligne 4 sur sa deuxième longueur, à sa droite). Un
  disque garde la même taille à l'écran à tous les zooms, pour que son numéro se lise toujours.
- **Limites connues**, relevées sur le mur inventé de l'exemple publié (`input/`) : le tracé fait
  partir la branche de la ligne 6 une dégaine trop bas, donne le relais commun aux lignes 19 et 20
  à la seule ligne 20 et propose pour la 19 un relais là où il n'y en a pas ; la détection manque
  les dégaines vues de dessous dans le toit. À reprendre si ces cas se présentent sur de vrais murs.

### 5. Profils

Le profil se règle sur la ligne, tronçon par tronçon. Deviner l'inclinaison sur une image de face
est peu fiable : Quickdrawn n'en propose pas, mais il aide à les donner vite.

- **Les pans** : sur un plan, chaque pan plat est d'une teinte unie. Quickdrawn les repère : un
  changement de pan le long d'une ligne est un endroit où le profil peut changer. Une même teinte ne
  dit pas le profil : sur le plan d'essai, le brun est vertical sur une bande et en dévers sur une
  autre.
- **Ce qu'on clique dit où va le profil** : un disque ou un relais, toute la ligne ; un point ou un
  tronçon, à partir de là, en suivant la souris le long de la ligne, vers le haut ou vers le bas,
  jusqu'au clic ; un pan, hors des lignes, tous ses tronçons, même ceux déjà réglés, car un pan plat
  n'a qu'un angle.
- **Les profils sont facultatifs** : sans aucun profil, tout fonctionne. Les voies s'affichent, et
  l'export se fait ; le plan y dit seulement qu'aucun tronçon n'a de profil.
- **Au départ, aucun tronçon n'a de profil** : il est en pointillés gris, qui montrent où cliquer.
  Pas de profil proposé d'office, qui partirait à l'export sans que personne l'ait regardé, ni de
  profil étendu tout seul au reste du pan. « Il reste … tronçons sans profil » montre une à une les
  lignes qui en ont.
- **Un tronçon est connu par ses deux bouts** : quand la ligne 5 fait un détour par les dégaines de
  la ligne 6, son tronçon A3–B4, qui rejoint la ligne 6, a son propre profil, et les tronçons
  communs au-dessus ne comptent qu'une fois.
- **Le disque n'a pas de tronçon** : un fil gris le relie au premier point de sa ligne, sans
  profil. Une moulinette faite de son seul relais n'a donc aucun tronçon, ni profil : un jalon placé
  à son pied lui en donne un.
- **Un choix reste attaché à son tronçon** : si une correction des lignes le fait disparaître, puis
  est annulée, le tronçon revient avec son profil.
- **La liste des profils se règle ici** : on en ajoute au moment où on les rencontre (« Nouveau
  profil… » dans le menu), on change leur libellé et leur angle, on en supprime. Le menu les range
  par angle (touches 1 à 9).
- **La couleur d'un profil suit son angle, sans saut** : vert pour le vertical, du bleu au violet
  pour une dalle, de l'orange au rouge pour un dévers, un rouge sombre pour un toit. Deux angles
  voisins ont des couleurs voisines.

### 6. Les voies

- **Charger la liste des voies** : une liste mal écrite est refusée avec la ligne et la colonne de
  l'erreur, et ce que le format attend à cet endroit ; les voies d'avant restent. Un champ inconnu
  (une faute de frappe, « colour ») est refusé lui aussi : il ferait perdre la couleur sans rien
  dire.
- **Voir les voies** côte à côte et en couleur sur le plan, avec les disques, comme sur le site. Un
  clic sur une voie ou un disque montre tout ce que la liste dit des voies de la ligne.
- **Les alertes**, à corriger dans la liste ; un clic sur une alerte montre l'endroit sur le plan.
  Elles ne s'ouvrent seules que s'il y a quelque chose à signaler.
  - **Erreurs**, qui bloquent l'export, car le site afficherait un résultat faux : une voie sur une
    longueur qui n'existe pas ; une couleur inconnue (« vret ») ou encore à choisir ; deux voies de
    la même couleur sur une longueur ; un nom de longueur qui ne désigne plus la même longueur
    qu'au chargement ; deux lignes du même numéro ; un texte d'exemple du modèle resté dans la
    liste.
  - **Avertissements** : une couleur donnée par son seul code, absente de la palette ; une longueur
    sans voie (peut-être en cours d'ouverture) ; des traits ou des disques qui se chevauchent.
- **Un modèle de fichier** à remplir, d'après les lignes tracées : une voie par longueur des lignes
  qui ont leur disque, du bas vers le haut et de gauche à droite sur chaque ligne, avec le nom de sa
  longueur, et sa couleur à choisir. La première voie montre tous les champs, avec des
  exemples entre crochets (« [Nom de la voie] »), et sa ligne une consigne d'exemple : un exemple
  oublié est une erreur, pour qu'il ne parte pas sur le site. Le nom du mur, la palette, et les
  cotations et les consignes des lignes viennent de la liste déjà chargée, celle du renouvellement précédent ; pour
  un mur nouveau, le nom de l'image et une palette d'exemple. Les exemples suivent la langue de
  l'écran. Le détail est dans `format-voies.md`.

### 7. Enregistrement et export

**Le projet** garde tout le travail sur une image, pour le reprendre plus tard : l'image d'origine en
pleine résolution, le cadre, les exemples et les sensibilités, chaque point avec son origine, les
lignes et leurs chemins, les commentaires, les profils, la liste des voies chargée (avec les noms
des longueurs à ce moment) et l'étape affichée.

- **Il s'enregistre tout seul dans le navigateur**, peu après chaque changement : on ferme l'onglet,
  on retrouve le travail le lendemain. L'écran de départ liste les projets enregistrés, le plus
  récent en haut, avec une vignette, la date et l'étape où on l'a laissé, pour les reprendre ou les
  supprimer.
- **Il se télécharge dans un fichier** `.quickdrawn` (quelques Mo, avec l'image), qui se rouvre sur
  n'importe quel ordinateur où Quickdrawn est installé : le navigateur perd ses données si on les
  efface, et ne les retrouve qu'à la même adresse.
- Un projet abîmé, ou d'une version plus récente, reste listé comme « Projet illisible », avec la
  raison : il ne cache pas les autres. Si le navigateur refuse d'enregistrer, on travaille quand
  même, et un message invite à télécharger le projet.
- Le format a un numéro de version, pour que Quickdrawn sache lire les anciens projets si le format
  change. Il est en version 1.
- Corrigé à la main, le projet d'une image d'essai peut devenir son tracé de référence, pour mesurer
  la détection.

**L'export pour le site** produit une seule archive `.zip`, au nom de l'image, décrite dans
`format-plan.md` :

- `plan.json`, le plan : chaque disque, dégaine, jalon et relais une fois, numéroté ; chaque ligne,
  avec ses longueurs ; chaque longueur, sous son nom, avec la suite des numéros de ses points et le
  profil de chacun de ses tronçons, s'il en a un. Deux longueurs qui passent par le même tronçon ont
  les deux mêmes numéros : le site trouve les tronçons communs sans calcul. Le nom d'un relais est écrit une fois, sur son point, comme le
  commentaire d'un point ; celui d'un disque, sur sa ligne. Pas de tailles : le site les déduit de
  l'écart entre les disques ;
- `plan.webp`, l'image du mur recadrée et redressée, en pleine largeur, pour rester nette quand on
  l'agrandit sur téléphone ;
- `routes.json`, **la liste des voies chargée, telle quelle** : Quickdrawn ne transforme pas les
  voies, c'est le site qui les dessine d'après les lignes. Il reçoit ainsi en une fois des lignes et
  des voies vérifiées ensemble. On refait l'export à chaque renouvellement.

Une seule archive plutôt que des fichiers séparés : le navigateur renomme sans rien dire un fichier
déjà téléchargé (`plan(1).webp`), et le plan désignerait alors l'image de l'export précédent.

**L'export est refusé** tant que le site afficherait un résultat faux ou incomplet, avec un message
qui dit quoi corriger, et où :

- une erreur des lignes : une ligne sans relais, deux lignes du même numéro, une ligne qui finit
  sur un relais proposé que personne n'a validé (c'est une supposition, et le site y ferait finir
  des voies), une ligne dont le disque ou un point sort de l'image exportée (le site ne la
  dessinerait pas en entier) ;
- une erreur de la liste des voies chargée (ses avertissements ne bloquent pas) ;
- des lignes pas à jour : seule l'étape « Lignes » adapte les lignes au cadre et à la détection, dès
  qu'on l'ouvre ; si l'un ou l'autre a changé depuis, il faut y repasser ;
- une image recadrée de plus de 16 383 pixels de côté, la plus grande que le WebP puisse écrire : la
  réduire sans rien dire changerait toutes les places du plan.

**Pas d'image du tracé** (décidé le 06/12/2026) : le plan avec les lignes et les voies, à imprimer
pour l'afficher dans la salle, ne sera pas fait.

## Choix techniques

- **TypeScript et Svelte, avec Vite**, sans SvelteKit : Svelte écrit l'interface en composants qui
  ressemblent à du HTML et se mettent à jour seuls quand une valeur change ; Vite traduit le tout
  en HTML, CSS et JavaScript ordinaires. Quickdrawn construit n'est fait que de fichiers : aucun
  serveur ne fait tourner de code.
- **Sur GitHub Pages, et en local** : Quickdrawn construit est publié sur GitHub Pages
  (`https://nclro.github.io/quickdrawn/`) à chaque envoi sur `main`, pas sur le site du club. Il se
  lance aussi sur l'ordinateur, avec Node.js (installé avec asdf). Dans les deux cas, il tourne dans
  le navigateur et n'envoie rien sur internet.
- **pdf.js**, le lecteur de PDF de Mozilla (licence Apache 2.0, compatible avec la GPL v3), chargé
  seulement à l'ouverture d'un PDF (environ 1 Mo).
- **La détection écrite en TypeScript** : comparer l'image aux exemples et garder ce qui leur
  ressemble assez. Elle tourne en arrière-plan (un « worker »), pour que l'écran ne se fige pas.
  OpenCV.js (environ 9 Mo) seulement si les photos l'exigent, et alors chargé seulement pour elles.
- **Le moteur séparé de l'interface** : la détection, les lignes, les profils, les voies, la lecture
  et l'écriture des fichiers ne savent rien de l'écran ; l'interface affiche et transmet les clics.
  Le moteur se teste avec Vitest. Les mesures portent sur les images de `_exemples/`, qui ne sont
  pas publiées : elles ne tournent que sur cet ordinateur. Les autres tests tournent aussi sur
  GitHub, à chaque envoi d'une branche, avec la construction (`.github/workflows/ci.yml`).
- **Les projets dans la base de données du navigateur** (IndexedDB), car l'image pèse plusieurs Mo.
  Le fichier `.quickdrawn` est un texte JSON, avec l'image en base64. Fichier et navigateur passent
  par la même lecture, qui vérifie chaque valeur : un changement de format se traitera à un seul
  endroit.
- **L'interface en français et en anglais** : aucun texte n'est écrit directement dans l'écran ;
  chacun a un nom et se trouve dans `fr.ts` et `en.ts`, et TypeScript signale un texte oublié dans
  une langue. La langue suit celle du navigateur, et un bouton FR / EN en change. L'anglais sert à
  ceux qui trouveront le code sur GitHub (d'autres clubs).
- **Code clair, concis et explicite**, en anglais ; documentation en français, rédigée pour une
  personne non développeuse, sauf `README.md`, la traduction anglaise de `README.fr.md`.
- **Licence GPL version 3 ou ultérieure** : n'importe qui peut réutiliser le code, mais une version
  modifiée et diffusée doit rester libre, sous la même licence. « Ou ultérieure » : chacun peut
  aussi suivre une version plus récente de la GPL, si la Free Software Foundation en publie une ;
  c'est l'usage le plus courant. Le texte de la version 3 est dans le fichier `LICENSE`.
- **Tout dossier hors git a un nom qui commence par `_`.** Les images d'essai (`_exemples/`) ne sont pas
  publiées, ni leur description : elles restent seulement sur cet ordinateur, sans historique ni
  sauvegarde.

## Les images d'essai

Les essais portent sur des images variées, rangées dans `_exemples/` et décrites dans
`_exemples/LISEZMOI.md` : un plan de salle en PNG et en PDF, avec son tracé validé, des photos de
murs de face, de côté, d'en haut, au grand angle, et des captures d'écran. Chaque image corrigée à
la main dans Quickdrawn peut devenir une nouvelle référence.

**Les photos sont beaucoup plus difficiles que les plans** : les dégaines y font quelques pixels, la
perspective est forte, et elles se perdent parmi des centaines de prises, des cordes et des
personnes. Il faut y attendre moins d'automatique, et plus de retouches. Les cordes pendues aux
relais sont un bon indice de l'emplacement des lignes.

Premiers essais sur deux photos, le 06/12/2026 : sur un mur vu de face, les colonnes de dégaines
sont trouvées et suivies, mais des bouts de corde et des bords de prises passent pour des dégaines,
et les dégaines d'un pan foncé sont manquées ; sur un mur vu de côté, en forte perspective, presque
rien n'est trouvé. Aucun réglage de la sensibilité ne sépare les vraies dégaines des fausses.
Pistes : comparer en couleur plutôt qu'en gris, des conseils de prise de vue (de face, de loin, en
pleine résolution, un pan par photo), puis la tolérance aux dégaines penchées ou la correction de
la perspective.

## Questions ouvertes

- La façon de lancer Quickdrawn sur l'ordinateur : une commande qui ouvre le navigateur, ou un seul
  fichier HTML qu'on ouvre d'un double clic. Elle doit garder la même adresse d'une fois sur
  l'autre, pour que le navigateur retrouve les projets enregistrés.
