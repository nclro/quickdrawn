# Besoins

Ce que doit faire QuickDrawn, d'après la description du 04/12/2026, vérifiée et complétée, puis les
réponses du même jour : toutes les propositions ont été validées ou tranchées le 04/12/2026. Le
05/12/2026, les étapes ont été réorganisées : le regroupement en lignes et les corrections manuelles
se font ensemble, à l'étape 4. Ce qui reste à décider est rassemblé à la fin, dans « Questions
ouvertes ».

## Le but

À partir d'une image d'un mur d'escalade, plan ou photo, détecter les dégaines et les relais des
voies de la manière la plus automatique possible, pour pouvoir ensuite tracer les lignes sur l'image.

- Accepter le plus de formats d'image possible, y compris le PDF.
- Servir à n'importe quelle salle : rien de propre à une salle dans le code.
- QuickDrawn s'occupe des **lignes**, des **relais**, des **profils** et du **chemin de chaque
  voie**. Les lignes ne changent quasiment jamais ; les voies changent tous les quelques mois :
  QuickDrawn sert donc **à chaque renouvellement des voies**, pas seulement une fois par mur.
- QuickDrawn s'utilise **sur ordinateur**, pas sur téléphone. C'est le site qui affiche le résultat
  sur téléphone.

## Le vocabulaire

Le code est en anglais. Les mots retenus pour chaque notion (validés le 04/12/2026) :

| Français | Anglais (code) | Sens |
|---|---|---|
| mur | wall | ce que montre l'image |
| ligne | line | une colonne de dégaines, du disque au relais ; elle porte une ou plusieurs voies |
| voie | route | un itinéraire d'escalade sur une ligne (cotation, couleur, ouvreur…) |
| dégaine | quickdraw | un point d'assurage le long de la ligne |
| relais | anchor | le point en haut, où finit la voie |
| disque | disc | le repère numéroté placé sous la ligne |
| branche | branch | le chemin d'une ligne vers un deuxième relais |
| chemin | path | la suite de points que suit une voie, du disque à son relais |
| cotation | grade | la difficulté d'une voie (« 6a+ ») |
| couleur | color | la couleur des prises d'une voie |
| ouvreur | setter | celui qui a ouvert la voie |
| consigne | instruction | une règle à suivre sur une voie ou une ligne (« Sans colo ») |
| moulinette | top-rope line | une ligne sans dégaine : un relais et un disque |
| profil | profile | l'inclinaison du mur sur une portion de ligne |
| dalle, vertical, dévers, dévers+ | slab, vertical, overhang, steep overhang | les profils |
| recadrage | crop | la partie de l'image qu'on garde |
| sensibilité | sensitivity | le réglage qui décide à partir de quand un point ressemble assez à un exemple |

## Ce qu'on décrit

- Une **voie** a un point en bas (le disque), une suite de points (les dégaines), et finit sur un
  point (le relais).
- Une **ligne** commence sur un disque et peut porter plusieurs voies.
- En général, une ligne a un seul relais. Rarement, les voies d'une ligne finissent sur des relais
  différents, voisins : c'est une **branche**. Par exemple : la ligne 24 et son relais 24b.
- Une voie peut aussi passer par une dégaine de la ligne voisine et finir sur un autre relais (cas
  réel dans la salle du club).
- Le **disque** est un repère placé automatiquement sous la dégaine la plus basse, comme sur le site
  aujourd'hui. On peut le déplacer à la main. Il n'est pas cherché dans l'image.
- Une **moulinette** est une ligne sans dégaine : un relais et un disque, avec un chemin vide
  (validé le 04/12/2026). Ses voies sont dessinées par un trait droit, en pointillés, du disque au
  relais. Au regroupement en lignes, un relais sans dégaine en dessous devient une moulinette. Par
  exemple : la ligne 26.
- Le **profil** d'une voie est une succession, par exemple dévers – vertical – dévers+. On cherche à
  le détecter, et la liste des profils est paramétrable.
- Les profils du site sont **dalle, vertical, dévers, dévers+**. La liste est réglable pour chaque
  mur. Chaque profil a un libellé, dans la langue de la salle, et un angle (décidé le 06/12/2026, à
  la place d'un nom français et d'un nom anglais) : sur le site, dalle −18°, vertical 0°,
  dévers 16°, dévers+ 42°. L'angle sert au petit dessin du profil et à ranger les profils du moins
  raide au plus raide (filtre et tri « profil max » du site). Une salle en a un seul, une autre
  cinq. **Au départ, un mur n'a aucun profil** (décidé le 06/12/2026, à la place d'un seul profil
  vertical, qui avait lui-même remplacé la liste du site, validée le 04/12/2026) : on les ajoute au
  fur et à mesure qu'on les rencontre (« toit », 80°), on en renomme, on en supprime.
- **La couleur d'un profil suit son angle, sans saut** (décidé le 06/12/2026) : vert pour le
  vertical ; du bleu vers un violet foncé pour une dalle, de plus en plus foncé à mesure qu'elle
  penche ; de l'orange vers le rouge pour un dévers. Entre deux angles voisins, les couleurs sont
  voisines : on passe du vert au bleu par un bleu-vert, du vert à l'orange par un vert olive, et
  non d'un coup.
- Le profil appartient au mur plutôt qu'à la voie (décidé le 04/12/2026). On découpe chaque ligne en tronçons
  (entre deux dégaines) et on donne un profil à chaque tronçon. Le profil d'une voie s'en déduit, y
  compris quand elle finit sur le relais d'une branche. Dans la salle du club, les voies d'une même
  ligne ont toujours le même profil.
- Les lignes sont numérotées de gauche à droite par défaut, comme dans la salle du club (validé le
  04/12/2026). Le sens (de gauche à droite ou de droite à gauche) et le premier numéro (1 par défaut ;
  27 pour un deuxième mur qui suit) se règlent sur les disques, à l'étape 4 (décidé le 05/12/2026) :
  on change le numéro du disque d'un bout de la rangée, et les autres suivent.

## Les voies

**Décidé le 04/12/2026 :**

- QuickDrawn trace **le chemin de chaque voie**. Par défaut, une voie suit sa ligne jusqu'au relais
  qui porte le numéro de la ligne. Les cas particuliers, une voie qui finit sur le relais d'une
  branche (24b), ou qui passe par une dégaine de la ligne voisine et finit sur un autre relais, sont
  donnés par la liste des voies, qui nomme ce relais (revu le 06/12/2026 : ils devaient d'abord se
  corriger à la main dans QuickDrawn).
- QuickDrawn sert **à chaque renouvellement des voies** : on rouvre le projet du mur, on charge la
  nouvelle liste des voies, on regarde les alertes et les voies sur le plan, puis on exporte :
  l'archive emporte la liste des voies avec les lignes (revu deux fois le 06/12/2026 : les voies
  n'étaient plus exportées, puis la liste chargée a été ajoutée à l'archive).
- La liste des voies passe du CSV à un fichier **JSON**, avec toutes les informations du CSV. Elle
  donne le **numéro de ligne** de chaque voie et, pour les seuls cas particuliers, le **relais** où
  elle finit (revu le 06/12/2026).
- **La liste des voies est écrite par l'utilisateur**, dans notre format, décrit dans
  **`docs/format-voies.md`**. Le CSV actuel du club a été converti dans `_exemples/`, avec l'outil
  `tools/csv_to_routes.py`.
- La **couleur** peut s'écrire de plusieurs façons : un nom de la palette (« rouge »), un code
  hexadécimal (« #d22027 »), ou deux couleurs pour une **voie bicolore** (même si la salle du club
  n'en a pas).
- **Un seul fichier pour le site** : le plan, les voies et leurs chemins ensemble (le chemin d'une
  voie renvoie aux points du plan : séparés, ils risqueraient de se désaccorder), plus l'image.

**La liste des voies dit tout, QuickDrawn vérifie** (décidé le 06/12/2026, à la place du choix d'un
chemin à la main décidé le 04/12/2026) : une fois les lignes tracées, leurs numéros et les noms des
relais sont connus ; l'utilisateur les écrit dans la liste des voies, et le chargement ne sert qu'à
vérifier la liste et à montrer les voies sur le plan. Rien ne se règle voie par voie dans
QuickDrawn : pour changer une voie, on change la liste, puis on la charge de nouveau.

- **Les relais sont nommés automatiquement**, d'après les lignes tracées : celui d'une ligne porte
  son numéro (24) ; celui d'une branche, le numéro de sa ligne et une lettre (24b, puis 24c…, dans
  l'ordre où les branches ont été tracées). Le nom d'un relais de branche est écrit au-dessus de
  lui, aux étapes des lignes et des voies.
- **La liste nomme le relais, pas le chemin** : c'est ce que l'ouvreur connaît, ce que le site
  affiche déjà (« Relais 24b ») et ce que donne la colonne Relais du CSV. Les deux ne diffèrent que
  si deux chemins d'une même ligne vont au même relais : QuickDrawn le signale.

**Trois niveaux** (décidé le 04/12/2026) :

| Niveau | Contenu | Change… |
|---|---|---|
| 1. points fixes | les disques, les dégaines, les relais, chacun enregistré une seule fois | presque jamais |
| 2. lignes | numéro, disque, et un ou plusieurs chemins : les dégaines du bas vers le haut, puis le relais | rarement |
| 3. voies | chargées depuis la liste des voies, puis rattachées à leur ligne et à leur relais | tous les quelques mois |

Une **déviation** est un chemin de plus sur la même ligne (décidé le 04/12/2026), plutôt qu'une nouvelle
ligne « 5a » : le numéro et le disque restent ceux du mur, le disque montre toutes les voies qui en
partent, et la liste des voies n'a besoin que du numéro de ligne, et du relais quand ce n'est pas
celui de la ligne. Le premier chemin est celui par
défaut. Une branche comme la 24b est un cas de déviation (dégaines de la ligne 24 numérotées
D1 à D8 du bas vers le haut, dégaines de la branche E1 à E3) :

```
ligne 5  — disque 5
  chemin par défaut : A1 A2 A3 A4 A5 → R5
  déviation         : A1 A2 A3 B4 B5 → R6     (B4, B5 : dégaines de la ligne 6)
ligne 24 — disque 24
  chemin par défaut : D1 D2 D3 D4 D5 D6 D7 D8 → R24
  chemin 2          : D1 D2 D3 D4 D5 E1 E2 E3 → R24b
ligne 26 — disque 26  (moulinette)
  chemin par défaut : (aucune dégaine) → R26
```

**La correspondance** (niveau 3) : chaque voie de la liste est rattachée à sa ligne par son numéro,
et prend le chemin par défaut ; quand la liste nomme un relais, elle prend le chemin de sa ligne qui
y va (revu le 06/12/2026).

- Une voie est reconnue par sa ligne et sa couleur (une seule voie d'une couleur sur une ligne, comme
  sur le site).
- Le **profil** n'est pas dans la liste des voies : il se règle dans QuickDrawn, **sur la ligne**,
  tronçon par tronçon, et chaque voie en hérite le long de son chemin (décidé le 04/12/2026). Une
  voie déviée prend le profil des tronçons de la ligne voisine qu'elle emprunte.
- La partie `lines` de la liste des voies (consignes de toute une ligne, comme « Laissez la
  moulinette ») est gardée (décidé le 04/12/2026).
- La **consigne de la ligne** (« Laissez la moulinette ») va avec la ligne, plus avec chaque voie.
- La palette (nom → code), comme le `couleurs.json` du site, accompagne la liste : chaque salle a la
  sienne. Une couleur donnée par son seul code, absente de la palette, est signalée par un
  avertissement, qui invite à l'ajouter à la palette avec son nom (revu le 06/12/2026 : QuickDrawn
  la faisait nommer et gardait ce nom pour l'export, qui emporte maintenant la liste telle quelle).
- Une voie bicolore (`["noir", "blanc"]`) est dessinée en tirets alternant les deux couleurs, à la
  place et de la largeur d'un trait ordinaire, avec le même liseré (sombre, comme celui des traits
  du site) ; sa part de l'anneau du
  disque est coupée en deux moitiés ; dans la liste des voies, une pastille coupée en deux et le nom
  « noir et blanc » (validé le 04/12/2026).
- La **date** s'écrit `2026-08` (année-mois) : sans ambiguïté, et facile à trier.
- Les noms des champs sont en anglais, comme le code ; QuickDrawn affiche des libellés en français.

Le détail du format, un exemple et la correspondance avec les colonnes du CSV :
**`docs/format-voies.md`**.

Le dessin :

- **Côte à côte, tronçon par tronçon** (validé le 04/12/2026) : sur chaque tronçon, entre deux
  points, les traits sont centrés selon le nombre de voies qui y passent, toutes lignes confondues
  (une voie déviée de la ligne 5 partage les tronçons B4–B5 avec les voies de la ligne 6).
  Aujourd'hui, le site calcule le décalage une fois pour toute la ligne : sur la branche 24b, les
  deux voies restent décentrées.
- **Échelle d'affichage** (validé le 04/12/2026) : le site dessine avec des tailles fixes en pixels
  de l'image de son mur (disque de rayon 19, traits espacés de 5,5 et larges de 4,5, pour une
  image où deux lignes voisines sont à environ 50 px). Sur l'image d'un autre mur, plus
  grande ou aux lignes plus serrées, ces tailles ne conviendraient pas. QuickDrawn calcule une
  échelle d'après l'écart habituel entre deux lignes voisines ; toutes les tailles en découlent. Pour
  le mur du club, elle retombe sur les tailles actuelles. Elle n'est pas exportée (revu le
  06/12/2026) : le site mesure lui-même l'écart entre ses disques. Le réglage « Taille », qui
  l'ajustait à l'œil de 50 % à 200 %, est supprimé (décidé le 06/12/2026) : il ne servait plus qu'à
  essayer d'autres tailles dans QuickDrawn, que le site n'aurait pas. Les chevauchements se
  vérifient à la taille du site, la seule qui compte.
- **Des traits plus fins et séparés** (essayé le 06/12/2026) : un trait large de 3,5 au lieu de
  4,5, avec le même liseré, et un léger vide entre deux traits voisins, là où le site fait se
  chevaucher leurs liserés. L'extension du site devra dessiner de même.

**L'extension du site sera adaptée** pour lire ce que QuickDrawn exporte : le plan et les lignes
(revu le 06/12/2026 : ni les voies, ni le chemin de chaque voie). C'est elle qui dessine les voies
sur le plan d'après les lignes, côte à côte tronçon par tronçon. L'utilisateur s'en charge, dans une
session ouverte dans le dossier du site. QuickDrawn n'exporte pas les fichiers actuels (décidé le
04/12/2026).

## Les étapes

**À chaque étape, on peut annuler ses actions et les rétablir** (demandé le 04/12/2026). Chaque étape a
son propre historique (décidé le 04/12/2026) : on annule toujours ce qu'on voit, et revenir à une
étape précédente ne défait rien de la suivante. Ctrl+Z annule, Ctrl+Y ou Ctrl+Maj+Z rétablit, et
les boutons « Annuler » et « Rétablir » ouvrent la barre d'outils de chaque étape. Un geste continu
compte pour une seule action : glisser un curseur, lui donner plusieurs crans de molette, tirer un
bord du cadre. Le zoom, la place de la vue et le genre choisi ne sont pas des actions : ils ne
s'annulent pas. Chaque étape garde ses 100 dernières actions, tant que l'image reste ouverte.

**L'aide de chaque étape s'ouvre avec le bouton « Aide »**, tout en haut, à côté de « Ouvrir un
autre fichier » (demandé le 05/12/2026) : elle ne prend plus de place sous l'image. Elle s'affiche
par-dessus le haut de l'étape, une ligne par geste ; les gestes, les touches et ce qui compte sont
en gras, les noms des boutons et des menus en italique. « Fermer » ou le bouton « Aide » la
referment, et elle suit l'onglet choisi.

### 1. Ouverture du fichier

- Les navigateurs lisent seuls le JPEG, le PNG, le WebP, l'AVIF, le GIF et le BMP. Le PDF se lit
  avec pdf.js (l'outil de Mozilla). Le HEIC (photos d'iPhone) et le TIFF demandent un module en plus,
  chargé seulement quand il sert.
- Plusieurs images dans un fichier (pages d'un PDF, TIFF à plusieurs pages) : on affiche une vignette
  par page ou par image, et on clique sur celle à traiter. Un projet = une image = un mur ; pour une
  autre page du même PDF, on ouvre un second projet (validé le 04/12/2026).
- Quand une page de PDF contient une grande image, comme un plan de constructeur, on extrait cette
  image telle quelle, à sa pleine résolution, souvent bien plus fine que la page, sans cadre ni
  cartouche ; sinon (plan dessiné en traits), on dessine la page. La pleine résolution sert
  à la détection ; l'image exportée pour le site est réduite (validé le 04/12/2026).
- Tout se fait dans le navigateur, sur l'ordinateur : rien n'est envoyé sur internet, ni l'image, ni
  la liste des voies, ni le projet (validé le 04/12/2026). Un plan de constructeur peut être
  confidentiel et les photos peuvent montrer des personnes ; QuickDrawn marche sans connexion. Pour reprendre un projet
  sur un autre ordinateur (où QuickDrawn est aussi installé), on télécharge son fichier
  `.quickdrawn`.
- On peut aussi ouvrir un projet QuickDrawn (`.quickdrawn`), pour reprendre son travail, ou un
  `plan.json` du site avec son image, pour repartir d'un tracé existant sans refaire la détection :
  ses lignes, ses dégaines et ses branches deviennent des points, des lignes et des chemins. Pour le
  mur du club, on repartirait ainsi du tracé actuel du site (validé le 04/12/2026).

### 2. Recadrage

- On ne garde que la partie qui nous intéresse.
- On peut aussi tourner l'image : par quarts de tour (photo enregistrée couchée), et à quelques
  degrés près avec un curseur, pour redresser un mur pris de travers. Redresser aide la détection.
  La rotation est gardée comme un réglage, sans modifier l'image d'origine. Pas de correction de la
  perspective pour l'instant : plus complexe, et elle déformerait le plan (validé le 04/12/2026).
- Le recadrage n'abîme pas l'image : il est gardé comme un cadre, à la manière du `cadrage` du
  `plan.json` du site, qu'on peut élargir plus tard. La détection ne cherche que dans le cadre. À
  l'export pour le site, l'image est coupée au cadre, donc plus légère (validé le 04/12/2026).

### 3. Réglage de la détection par l'exemple

- On entoure quelques dégaines et un relais comme exemples ; l'outil cherche dans l'image tout ce
  qui leur ressemble. Rien n'est écrit en dur sur l'allure d'une dégaine : la même méthode sert pour
  les plans d'autres fabricants et pour les photos.
- **Les gestes** (décidés le 04/12/2026) : on choisit Relais ou Dégaine avec deux boutons, dans
  cet ordre, bien distincts selon qu'ils sont choisis ou non ; Relais est choisi au départ. Glisser
  déplace le plan ; Maj + glisser entoure un relais ou une dégaine. Un menu demande alors s'il faut
  l'ajouter seul (un point validé, sans recherche), ou l'ajouter et chercher les semblables (un
  exemple). Un clic sur un point ou un exemple ouvre le même genre de menu, avec ce qu'on peut en
  faire ; pas de clic droit. Seuls les points et les exemples du genre choisi répondent aux clics :
  en mode Dégaine, on ne touche pas aux relais, et inversement. Les étapes se suivent dans des
  onglets (« Recadrage · Détection ») : revenir à la détection retrouve les points tels qu'on les a
  laissés, sans refaire la recherche si le cadre n'a pas changé. L'aide ne redit pas ce que les
  menus montrent.
- **La sensibilité est utile** : un curseur décide à partir de quelle ressemblance on garde un point.
  Chaque genre a la sienne (décidé le 04/12/2026) : le curseur, unique, règle celle du genre choisi,
  et la molette le fait avancer d'un cran. Le rechargement en direct est possible. Le calcul long
  (comparer chaque endroit de l'image aux exemples) se fait une seule fois, en arrière-plan. Bouger
  le curseur ne fait que changer le seuil : le résultat est immédiat.
- **Décider point par point** (décidé le 04/12/2026) : le menu d'un point douteux propose de le
  valider, ou de valider d'un coup tous les points douteux de son genre (« Valider les 7 dégaines
  douteuses ») ; celui d'un point sûr propose de le rendre douteux ; tous deux proposent de le
  retirer (bord de panneau, prise sombre, corde), et lui seul. Un point trouvé puis retiré reste affiché en gris
  barré, et son menu propose de le remettre ; un point ajouté seul puis retiré disparaît. Le menu
  d'un exemple propose de le retirer. QuickDrawn garde ces décisions après une nouvelle recherche ; un point
  validé ou rendu douteux reste affiché quelle que soit la sensibilité, et aucun point d'un autre
  genre n'est trouvé à sa place : un relais validé écarte toute dégaine qui touche son cadre, car
  certains relais sont faits de deux dégaines, et inversement. Les
  contre-exemples prévus d'abord, qui retiraient aussi tous les points semblables, sont abandonnés :
  un clic qui retire plusieurs points à la fois surprend.
- Afficher le nombre de points trouvés, mis à jour en direct (« 207 dégaines, 27 relais »), et les
  points douteux d'une autre couleur (orange) : ceux dont la ressemblance est proche du seuil réglé
  par le curseur. Ce sont eux qu'il faut regarder de près (validé le 04/12/2026).
- **Pas besoin de tout trouver** (décidé le 05/12/2026) : la détection trouve la plus grande partie
  des points ; ce qui manque s'ajoute d'un clic à l'étape 4, où l'on corrige les lignes.
- Réutiliser les réglages d'un autre projet : un bouton « reprendre les réglages d'un autre projet »
  propose les projets enregistrés dans le navigateur ; QuickDrawn reprend leurs exemples (petites
  images découpées autour des points entourés) et sensibilité, et lance la détection.
  Utile pour une nouvelle image du même mur ou d'un mur de la même salle ; ne marche bien qu'entre
  images qui se ressemblent (validé le 04/12/2026).
- **Plus tard, si ce n'est pas trop complexe** : lire des lignes déjà dessinées sur un plan, comme
  les pointillés verts d'un modèle 3D de salle (une des captures d'essai).

### 4. Lignes : regroupement et corrections (étapes réunies le 05/12/2026)

Le regroupement en lignes et les corrections manuelles, prévus d'abord en deux étapes, se font
ensemble (décidé le 05/12/2026). L'étape reçoit les relais et les dégaines trouvés par la détection,
une partie seulement ; elle trace les lignes, puis on corrige tout au clic.

**Au début, le tracé automatique** (validé le 04/12/2026) :

1. trier les points grâce à l'alignement : les relais sont alignés en haut du mur et les dégaines
   forment des colonnes. On s'en sert pour garder un point douteux aligné avec d'autres, et pour
   reclasser en relais un point trouvé en haut d'une colonne (certains relais sont faits de deux
   dégaines) ;
2. relier les dégaines en colonnes, de bas en haut : chacune à la plus proche au-dessus d'elle, en
   suivant la direction de la colonne, pour les lignes courbes ;
3. rattacher chaque relais à la colonne qui monte vers lui ; un relais sans colonne devient une
   moulinette ;
4. repérer les branches : deux relais qui tirent sur la même colonne donnent un chemin par défaut
   et une branche (comme la 24b) ;
5. numéroter les lignes de gauche à droite, à partir de 1 ;
6. placer les disques sous la dégaine la plus basse de chaque ligne, écartés s'ils se touchent.

C'est ce qui est fait à la main aujourd'hui dans `_existant/plan-reglages.json`.

**Ensuite, on corrige tout au clic** (décidé le 05/12/2026) :

- la molette zoome, et on déplace le plan facilement ;
- un clic sur le plan permet d'ajouter un relais ou une dégaine ; un menu, ou une barre d'actions,
  montre ce qu'on peut faire ;
- un clic sur un point existant permet de le déplacer (sa ligne suit), de le modifier (une dégaine
  devient un relais, ou l'inverse) ou de le supprimer (sa ligne se redessine) ;
- les autres corrections de la liste validée le 04/12/2026 : rattacher une dégaine à une autre
  ligne, couper une ligne en deux, fusionner deux lignes, faire d'une ligne une moulinette, déplacer
  un disque, renuméroter, tracer une branche ou un détour ;
- on n'ajoute pas de disque (décidé le 05/12/2026) : chaque ligne a exactement un disque, posé
  automatiquement et qu'on déplace. Ajouter des dégaines là où rien n'a été trouvé crée la ligne,
  et son disque dès qu'elle a son relais ; un disque ajouté à part pourrait laisser un disque sans
  ligne, ou une ligne avec deux disques.
- **le disque n'apparaît que si la ligne finit sur un relais** (décidé le 05/12/2026) : tant que
  son chemin principal ne monte à aucun relais, la ligne n'a pas de disque ; c'est une colonne à
  corriger, signalée « elle ne monte à aucun relais ». Un relais proposé par le tracé (en
  pointillé) compte : le disque est là, en attendant qu'on valide le relais. Le disque apparaît dès
  que la ligne a son relais (ajouté, rattaché, ou dégaine du haut changée en relais).

**Décidé le 05/12/2026** (le détail des gestes s'ajustera en construisant, avec des essais que
l'utilisateur regarde) :

- **Les gestes**, dans la suite de ceux de la détection, sans clic droit (un menu au clic se
  découvre tout seul, et le clic droit est malcommode sur un pavé tactile) :
  - molette : zoom autour du pointeur ; glisser sur le vide : déplacer le plan ;
  - glisser un point (dégaine, relais, disque) : le déplacer, sa ligne suit ; un disque lâché
    propose aussitôt « Aligner les autres disques sur celui-ci » (demandé le 05/12/2026) : les
    autres se mettent à sa hauteur, chacun sous sa ligne, et comptent ensuite comme déplacés à la
    main ; un clic ailleurs ou Échap laisse les autres où ils sont ;
  - clic sur le vide : un menu à cet endroit, « Ajouter une dégaine (D) », toujours en premier
    (Entrée la choisit ; décidé le 05/12/2026), « Ajouter un relais (R) », « Fermer » ; la lettre
    choisit sans viser ; une dégaine ajoutée ainsi reste seule, sans qu'on devine sa ligne, et se
    relie ensuite (voir « Les chemins ») ;
  - clic sur une dégaine : « Changer en relais » (seulement sur la dernière dégaine d'un chemin, en
    haut d'une ligne qui ne monte à aucun relais : plus bas, elle couperait sa ligne en deux ;
    demandé le 05/12/2026), « Relier à partir d'ici » (voir « Les chemins »), « Rattacher à une
    autre ligne » (puis un clic sur la ligne), « Supprimer » ; sur un
    relais : « Changer en dégaine », « Relier à partir d'ici » (en descendant), « Supprimer », et,
    s'il n'a pas de ligne, « Faire une moulinette » ; sur un point douteux, « Valider » vient en premier ; sur un disque : « Changer le
    numéro », « Remettre à sa place » et « Aligner les autres disques sur celui-ci » s'il a été
    déplacé, « Fusionner avec
    une autre ligne » (puis un clic sur l'autre ligne : pour recoller une colonne coupée en deux),
    « Supprimer la ligne » (avec ses points, sauf ceux qui servent aussi à une autre ligne) ; sur un
    trait entre deux points : « Ajouter une dégaine ici (D) » en premier (une dégaine manquée est
    souvent sur le trait, qui passe tout droit), puis « Couper la ligne ici » sur le chemin
    principal, ou « Supprimer ce chemin » sur un chemin en plus, et, pour une ligne sans disque
    (qui ne monte encore à aucun relais), « Fusionner avec une autre ligne » et « Supprimer la
    ligne », qu'offrirait son disque (demandé le 06/12/2026). La ligne fusionnée garde le numéro et
    le disque de celle dont on a ouvert le menu, sauf si seule l'autre a un disque : le numéro qu'on
    voit sur le mur reste, celui d'une ligne sans disque ne se voit pas ;
  - la ligne de ce qu'on clique (un point, un trait, un disque) est mise en évidence (demandé le
    05/12/2026) : elle est dessinée par-dessus les autres, qui pâlissent, sans être épaissie, et ses
    points se prennent avant ceux des autres lignes, ce qui permet de les déplacer là où les lignes
    se serrent ; Échap, une fois le menu fermé, ou un clic dans le vide la remet comme les autres ;
  - clic sur un point mis de côté par le tracé automatique (cadre gris en pointillé : un point
    douteux trouvé deux fois, ou qu'aucune ligne ne prend) : « Garder » ;
  - clic dans le cercle orange d'un endroit suspect (voir plus bas) : le menu de ce qui est
    dessous, avec en plus « Ne plus signaler » pour un grand écart ou une ligne très courte qu'on a
    regardés et qui sont justes (demandé le 05/12/2026) ;
  - Suppr supprime le point choisi ; Ctrl+Z et Ctrl+Y annulent et rétablissent ;
  - dans la barre d'outils : « Annuler », « Rétablir », « Vue d'ensemble », « Retracer toutes
    les lignes », qui refait le tracé automatique (et s'annule), et « Il reste 15 endroits à
    corriger » (« Plus rien à corriger » quand il n'y en a plus ; libellé demandé le 05/12/2026),
    qui montre tour à tour les endroits suspects (voir plus bas) : la vue se centre sur
    l'endroit et zoome jusqu'à montrer sa ligne et ses deux voisines. Une fois l'endroit montré
    corrigé, le bouton repart du premier qui reste : corrigés dans l'ordre, aucun n'est sauté.
- **Après une correction, seule la ligne touchée se redessine.** Une dégaine ajoutée sur un trait
  s'insère entre ses deux points, dans sa ligne et dans tout chemin qui passe par ce trait. Ajoutée
  ailleurs, elle reste seule, même à côté d'une ligne (décidé le 05/12/2026) : là où les lignes se
  serrent, la plus proche serait une devinette, souvent fausse ; on la relie ensuite au point
  d'en dessous. Un point que la détection trouve en plus, en revanche, rejoint la ligne la plus
  proche, là où il allonge le moins le trait (la hauteur seule tromperait sur une ligne courbe ou
  sur un détour) ; loin de toutes les lignes, il en commence une nouvelle. Une dégaine supprimée sort de sa ligne, qui relie ses
  voisines ; une ligne qui perd sa dernière dégaine devient une moulinette. Le tracé automatique ne
  défait jamais une correction, sauf si on demande « Retracer toutes les lignes ».
- **La numérotation se fait à cette étape** : les numéros sont portés par les disques, posés ici, et
  l'étape des voies rattache chaque voie à sa ligne par son numéro. Automatique, de gauche à droite
  à partir de 1 ; un numéro se change par le menu du disque, et il n'y a pas de réglage de
  numérotation dans la barre d'outils : le sens et le premier numéro se règlent sur les disques.
  Les lignes sans disque (sans relais) ont un numéro qu'on ne voit pas, pris après ceux de la
  rangée des disques, pour que les numéros affichés se suivent ; leur disque apparaît avec ce
  numéro, à changer s'il le faut.
  Quand on change le numéro du premier ou du dernier disque de la rangée (le plus à gauche ou le
  plus à droite), le menu propose aussi « Renuméroter les autres » : les autres disques suivent à
  partir de celui-là (27 à gauche donne 28, 29… vers la droite ; 1 à droite donne 2, 3… vers la
  gauche). Changer le numéro d'un disque du milieu ne change que lui.
- **Les disques** sont posés automatiquement, puis chacun se déplace seul : glisser un disque ne
  déplace que lui, sa ligne ne bouge pas. « Remettre à sa place » le rend au placement automatique.
- **Les chemins** : une ligne peut avoir plusieurs chemins (voir « Les voies »), et **tous se
  tracent à cette étape** ; la liste des voies choisit, pour chaque voie, l'un des chemins de sa
  ligne, en nommant son relais.
  - Un relais qui a ses propres dégaines, mais pas de disque (la 24b), est une **branche** : sinon
    ses dégaines et son relais seraient pris pour une ligne à part, ou une moulinette.
  - Un **détour** par les dégaines d'une ligne voisine jusqu'à un autre relais est un chemin de plus
    de la ligne d'où part la voie : la ligne 5 a son disque, le chemin A1 A2 A3 A4 A5 → R5, et le
    chemin A1 A2 A3 B4 B5 → R6. Les dégaines B4, B5 et le relais R6 restent aussi à la ligne 6.
  - **Un seul geste pour tout relier : « Relier à partir d'ici »** (décidé le 05/12/2026), sur une
    dégaine, puis un clic sur chaque point suivant, dans l'ordre, de bas en haut : chacun est relié
    au précédent, tout de suite, sans qu'aucun soit ajouté tout seul, et un relais termine. Le
    point cliqué peut être une dégaine isolée, un point mis de côté (cadre gris en pointillé), qui
    est alors gardé, ou un point d'une autre ligne ; là où la détection n'a rien trouvé, un clic
    dans le vide, ou sur un trait ou un disque, ouvre le menu « Ajouter une dégaine (D) », « Ajouter
    un relais (R) », et le point ajouté est relié au précédent. Créer et relier se mélangent donc
    dans un même geste.
    - Depuis le haut d'une ligne sans relais, la ligne continue : c'est ainsi qu'on lui ajoute ses
      dégaines manquantes et son relais, sans « Rattacher ».
    - Depuis le milieu d'une ligne, un nouveau chemin part de là : une branche, ou un détour. Pour
      le détour de la ligne 5 : A3, puis B4, B5 et R6 ; pour la 24b : la dégaine D5 de la ligne
      24, puis E1, E2, E3 et R24b. Cliquer d'abord un point plus haut sur le même chemin (A4)
      repart simplement de lui.
    - Une ligne que le chemin reprend entière, jusqu'à son relais, cesse d'être une ligne et son
      disque disparaît : une dégaine seule, ou une branche prise pour une ligne (E1 E2 E3 R24b).
    - Pendant ce mode, le chemin jusqu'au dernier point relié est en gras, un trait suit le
      pointeur depuis ce point, et un bandeau rappelle les touches : Retour arrière défait le
      dernier lien, Échap ferme le menu, puis arrête (ce qui est relié reste) ; la molette et le
      glisser zooment et déplacent toujours le plan. Chaque lien s'annule aussi par Ctrl+Z. Le
      chemin se nomme par sa ligne et son relais (« 5 → R6 »).
    - On ne devine pas la ligne d'un point à relier d'après le dernier point cliqué hors de ce
      mode : un clic pour regarder une dégaine, puis un ajout ailleurs, les relieraient par
      erreur, sans qu'on le voie.
    - **Depuis un relais, on descend** (demandé le 05/12/2026) : « Relier à partir d'ici » sur un
      relais, puis un clic sur chaque dégaine en descendant ; chacune est reliée sous la
      précédente, et le disque se place sous la plus basse. Un clic dans le vide n'y propose que
      « Ajouter une dégaine (D) », et un relais cliqué ne fait rien. Une moulinette continue vers le
      bas et garde son numéro ; un autre relais commence une nouvelle ligne au premier lien,
      numérotée après les autres. Une dégaine seule est reprise, et la descente continue. Une
      dégaine d'une autre ligne y raccroche le tracé et termine : les points reliés deviennent un
      chemin de cette ligne, de cette dégaine jusqu'au relais, et la ligne faite en descendant
      disparaît. Retour arrière, Échap et Ctrl+Z font comme en montant.
  - **Les points partagés** : déplacer B4 déplace aussi le chemin ; une dégaine ajoutée entre B4 et
    B5 entre dans la ligne 6 et dans le chemin, qui passe par ces deux points voisins ; supprimer B4
    relie ses voisins dans chacun (B3–B5 pour la ligne 6, A3–B5 pour le chemin).
  - **Côte à côte, jamais l'un sur l'autre** (demandé le 05/12/2026) : quand plusieurs tracés
    passent entre les deux mêmes points (le détour le long de la ligne 6, deux chemins qui se
    suivent), le premier reste sur les points et les autres se dessinent à côté, d'un côté puis de
    l'autre, chacun à la couleur de sa ligne ; un chemin principal passe avant les autres chemins.
    Seul le début d'un chemin, le long du chemin principal de sa propre ligne, n'est pas redessiné :
    c'est le même tracé.
- **Revenir à la détection après avoir corrigé les lignes** : en revenant à l'étape 4, les lignes
  s'adaptent. Les points trouvés en plus rejoignent les lignes (ou en commencent une), les points
  retirés en sortent, comme pour un ajout ou une suppression à la main ; les corrections faites à
  l'étape 4 restent (points ajoutés, déplacés ou supprimés, rattachements, numéros). Un point
  retrouvé un peu décalé (un autre exemple, un autre redressement) reste le même point : il suit
  son nouveau cadre, sauf s'il a été déplacé à la main. Un point supprimé ou mis de côté le reste,
  même si la détection cesse un temps de le trouver (la sensibilité baissée puis remontée) ; seul
  « Retracer toutes les lignes » l'oublie. Si l'on ouvre l'onglet Lignes avant de donner un
  exemple, les lignes sont tracées dès que la détection trouve des points.
- **Le disque d'une moulinette**, qui n'a pas de dégaine sous laquelle se placer, se pose sous son
  relais, à la hauteur des disques des lignes voisines.
- **Un disque garde la même taille à l'écran** (demandé le 05/12/2026) : un rayon de 11 pixels à
  tous les zooms, comme la largeur des traits, si bien que son numéro se lit toujours pareil et
  qu'il ne grossit ni avec le zoom ni avec un cadre plus serré. Sa place, elle, se calcule à
  l'échelle du mur.
- **Une colonne de dégaines sans relais** : si la dégaine du haut est à la hauteur des autres relais,
  elle est reclassée en relais ; sinon, un relais douteux (losange orange en pointillé) est proposé
  là où la colonne, prolongée, croise la rangée des relais, à valider ou à déplacer ; si cette
  rangée ne se déduit pas, la ligne est signalée. Aucun relais n'est proposé sur un relais déjà là,
  trouvé ou proposé pour une autre colonne (décidé le 05/12/2026) : des colonnes qui montent vers le
  même endroit vont vers des relais que la détection a manqués, et des relais empilés le
  cacheraient ; ces lignes sont signalées sans relais. Une ligne sans relais ne peut pas être
  exportée.
- **Les endroits suspects sont signalés**, car l'outil actuel ne dit rien quand une dégaine manque
  (la ligne passe tout droit) : un grand écart dans une colonne (sans doute une dégaine manquante),
  une colonne sans relais, une colonne très courte (une ou deux dégaines), un point douteux de la
  détection gardé parce qu'il est aligné avec d'autres. Deux lignes du même numéro sont aussi
  signalées : l'étape des voies ne saurait pas à laquelle rattacher leurs voies. Chacun est entouré
  d'un cercle orange, sauf les points douteux, déjà dessinés en orange (décidé le 05/12/2026) ;
  le bouton « Il reste … à corriger » entoure d'un cercle plus épais celui qu'il montre, quel qu'il soit. Un grand écart ou une ligne très courte peuvent être justes : « Ne plus
  signaler » les retire. Un point douteux se retire en le validant. Une ligne sans relais et deux
  lignes du même numéro sont des erreurs, signalées tant qu'elles ne sont pas corrigées : la ligne
  ne pourrait pas être exportée, ou ses voies pas rattachées.
- **Les couleurs des lignes** (demandé le 05/12/2026) : trois couleurs, l'une après l'autre de
  gauche à droite, pour distinguer chaque ligne de ses deux voisines : bleu nuit, violet et
  émeraude (pas de rouge), assez foncées pour ressortir sur les pans clairs et porter le numéro blanc des
  disques ; l'orange reste aux points douteux et aux endroits suspects, le gris aux points sans
  ligne.
- **Relais et dégaines se distinguent par leur forme** (décidé le 05/12/2026) : une dégaine est un
  cadre fin, un relais un losange rempli de la couleur de sa ligne, transparent pour laisser voir
  le plan, qu'on reconnaît même quand tout le mur est affiché (un cadre plus épais ne suffisait pas).
  Pas de rond pour les relais : ce sont les disques des numéros. Un petit point au centre de
  chaque dégaine et de chaque relais montre l'endroit exact qui est enregistré.
- **Un format de données générique et souple** (demandé le 05/12/2026), celui des trois niveaux
  décrits dans « Les voies » : chaque point (dégaine, relais) est enregistré une seule fois, avec son
  genre, sa place et son origine (trouvé par la détection ou placé à la main) ; une ligne a un
  numéro, un disque et un ou plusieurs chemins, chacun une suite de points du bas jusqu'au relais,
  qui renvoient aux points sans les recopier. Rien n'interdit donc qu'un point serve à plusieurs
  lignes, même si c'est rare : une dégaine sur deux lignes, deux lignes qui finissent sur le même
  relais. Ce qui a été réglé à la main est noté comme tel (un disque déplacé, un numéro changé, une
  dégaine rattachée à une autre ligne), pour que le tracé automatique et le retour de la détection
  ne le défassent pas.
- **Limites relevées le 06/12/2026** sur le mur inventé avec un toit (l'exemple de `input/`), où
  les lignes ont été corrigées à la main : le tracé automatique fait partir la branche de la
  ligne 6 une dégaine trop bas ; il donne le relais commun aux lignes 19 et 20 à la seule ligne 20,
  et propose pour la ligne 19 un relais là où il n'y en a pas ; la détection manque les 19
  dégaines vues de dessous dans le toit. À reprendre si ces cas se présentent sur de vrais murs.

### 5. Profils (validé le 04/12/2026)

Le profil se règle sur la ligne, tronçon par tronçon. QuickDrawn prépare le travail :

1. repérer où le profil change le long de chaque ligne (sur un plan : la ligne traverse un bord de
   pan, la teinte du panneau change, l'écart entre les dégaines se resserre brusquement) et la
   couper en morceaux à ces endroits ;
2. proposer un profil pour chaque morceau. Deviner l'inclinaison sur une image de face est peu
   fiable, surtout sur une photo : la proposition sera souvent à corriger.

On confirme ou on corrige d'un clic par morceau (petite liste des profils), avec un bouton « même
profil que la ligne voisine ». Si le repérage des changements se révèle trop peu fiable, on garde au
moins cette saisie rapide.

**Décidé le 06/12/2026**, après un essai sur le plan d'essai :

- **QuickDrawn repère les pans** : sur un plan, chaque pan plat est d'une teinte unie, bordée d'un
  trait fin. Le plan d'essai en compte 18, nettement découpés, et les changements de pan le long des
  lignes suivent les changements de profil des voies du site. Une même teinte ne dit pas le profil
  (le brun est vertical sur la bande en biais, en dévers sur la bande de droite) : elle dit seulement
  où le profil peut changer ;
- **le profil se règle entre les points** : chaque tronçon va d'un point au suivant, le premier du
  disque à la première dégaine (celui d'une moulinette, du disque au relais). Pas de points de
  changement à placer : le site n'a besoin que de la suite des profils de chaque voie, et une voie
  déviée prend d'elle-même le profil des tronçons qu'elle emprunte. Un tronçon à cheval sur deux
  pans prend celui qui en couvre la plus grande partie ; un coin de pan frôlé entre deux dégaines
  est laissé de côté (5 lignes du plan d'essai en frôlent un, qu'aucune voie du site ne compte) ;
- **un tronçon est connu par ses deux bouts** (décidé le 06/12/2026, après la revue de code) : le
  point du bas, ou le disque, et le point du haut. Quand la ligne 5 fait un détour par les
  dégaines de la ligne 6, son tronçon A3–B4, qui rejoint la ligne 6, et le tronçon B3–B4 de la
  ligne 6 arrivent au même point, mais chacun a son profil ; connus par leur seul point du haut,
  le premier se perdait. Les tronçons au-dessus, B4–B5 et suivants, sont communs aux deux lignes
  et comptés une fois ;
- **on choisit par ligne, le long d'une ligne ou par pan** (règles données le 06/12/2026, à la
  place d'un choix qui valait pour tout le pan ; d'abord avec une case « Toute la ligne » en haut du
  menu, remplacée le même jour par l'endroit cliqué) : ce qu'on clique dit où va le profil choisi.
  Les relais sont dessinés en losange gris, comme les disques :
  - **clic sur un disque ou un relais** : toute la ligne prend le profil, sur tous ses chemins,
    y compris les tronçons qu'elle partage avec une autre ligne. Rien n'est proposé
    ensuite pour les autres lignes du pan (retiré le 06/12/2026) : après un choix pour une ligne,
    QuickDrawn proposait de donner le même profil aux tronçons sans profil de son pan principal,
    deviné (celui qui porte le plus de ses tronçons). La sélection par pan fait la même chose sur
    le pan qu'on montre, sans question qui surgit ni pan deviné de travers ;
  - **clic sur un point ou un tronçon** : le profil part de l'endroit cliqué et suit la souris le long de la ligne, vers
    le haut comme vers le bas : chaque tronçon entre l'endroit cliqué et le tronçon le plus proche
    de la souris prend la couleur, jusqu'au clic (ou Entrée) qui le fixe ; Échap abandonne. Depuis
    un point, il part du côté où va la souris ; sur une ligne à branches, il suit la branche du
    tronçon atteint ;
  - **clic sur un pan**, hors des lignes : tous ses tronçons sont choisis, le pan est éclairci et
    le reste pâlit (un pan plat n'a qu'une inclinaison : la sélection remplace le bouton « même
    profil que la ligne voisine ») ; un clic sur l'un de ces tronçons ouvre le menu du pan, et le profil choisi va
    à tous, même à ceux déjà réglés (confirmé le 06/12/2026 : un pan plat n'a qu'un angle, et ce
    qui s'allume est ce qui change). Le menu dit combien le sont déjà (« Tout le pan : 29
    tronçons, dont 6 déjà réglés »). Un nouveau clic sur le pan (demandé le 06/12/2026), un clic
    ailleurs ou Échap abandonne ;
- **au départ, aucun tronçon n'a de profil** (décidé le 06/12/2026) : il est dessiné en trait gris
  fin, en pointillés, qui montre où cliquer. Il n'y a que deux états, sans profil et choisi : pas de
  profil proposé d'office, qui pourrait partir à l'export sans que personne l'ait regardé. Un choix
  ne va qu'aux tronçons auxquels on le donne : pas de diffusion automatique au pan. « Il reste …
  tronçons sans profil » (demandé le 06/12/2026, plutôt que de compter les lignes) montre une par
  une, dans l'ordre de leurs numéros, les lignes qui en ont encore, comme les endroits suspects des
  lignes ;
- **un choix reste attaché à son tronçon**, même quand une correction de l'étape des lignes le fait
  disparaître (un point supprimé) : si la correction est annulée, le tronçon revient avec son
  profil. L'export ne prendra que les tronçons du mur tel qu'il est ;
- **la liste des profils se règle à cette étape** : on en ajoute, on en renomme, on change leur
  angle, on en supprime, jusqu'au dernier. Les tronçons d'un profil supprimé n'ont plus de profil.

**Décidé le 06/12/2026, en le construisant** :

- un tronçon dont aucun pan ne couvre au moins un tiers du trait est « hors pan » : la sélection
  d'aucun pan ne le prend ;
- le menu dit d'abord à quoi va le profil (« Toute la ligne 4 : 9 tronçons », « Ligne 4 : d'ici,
  puis le long de la ligne… », « Tout le pan : 29 tronçons »), puis propose chaque profil rangé par
  angle (touches 1 à 9 de la rangée des chiffres, sans Maj sur un clavier AZERTY, ou du pavé
  numérique), puis « Nouveau profil… », pour ajouter un profil au moment où on le
  rencontre : la liste des profils s'ouvre, son libellé prêt à être tapé, et le menu reste ouvert
  pour le choisir aussitôt ; « Il reste … tronçons sans profil » ouvre le menu de toute la ligne ;
- le premier profil ajouté a pour angle 0°, les suivants celui du plus raide plus 15°, jusqu'à
  90° : sa couleur le distingue aussitôt des autres, en attendant qu'on règle son angle ; son
  libellé est sélectionné, prêt à être remplacé ;
- l'échelle des couleurs passe par six repères : violet à −30° (une dalle penche rarement plus),
  bleu à −10°, vert à 0°, orange à 12°, rouge à 45° (où sont la plupart des dévers), rouge sombre
  à 90° (pour qu'un toit se distingue d'un gros dévers). Entre deux repères, les couleurs se
  mélangent comme l'œil les voit (dans l'espace de couleurs OKLab), choisi parmi quatre solutions
  essayées : un mélange direct du rouge, du vert et du bleu, presque pareil, varie moins
  régulièrement en clarté ; un tour du cercle des teintes donne des couleurs plus vives, mais avec
  des cassures ; une palette arc-en-ciel toute faite est trop claire près de 0° pour se voir sur
  les pans clairs d'un plan ;
- la recherche des pans se fait sur une image réduite à 400 000 pixels au plus, ce qui borne sa
  durée quelle que soit la taille de l'image : 0,1 à 0,2 seconde sur le plan d'essai, une fois par
  projet et par cadre. Elle tourne donc sans « worker », l'écran figé ce court instant ; à revoir si
  les photos la rendent plus lente.

### 6. Les voies

- Charger la liste des voies (le fichier JSON, voir `docs/format-voies.md`). QuickDrawn signale les
  erreurs d'écriture avec le numéro de la ligne fautive.
- Les voir côte à côte et en couleur sur le plan, avec les disques, comme sur le site.
- Les cas particuliers, une branche ou un détour tracé à l'étape 4, sont donnés par la liste des
  voies, qui nomme le relais où finit la voie : l'écran ne fait que les vérifier (décidé le
  06/12/2026, à la place du choix d'un chemin à la main décidé le 05/12/2026).
- Une **liste d'alertes**, après le chargement de la liste des voies (validé le 04/12/2026). Un
  clic sur une alerte montre l'endroit concerné sur le plan. Les erreurs bloquent l'export, qui
  emporte la liste chargée ; les avertissements ne le bloquent pas (revu deux fois le 06/12/2026).
  - **Erreurs** (le site afficherait un résultat faux) : une voie sur une
    ligne qui n'existe pas (ligne 27 sur un mur de 26 lignes) ; une couleur inconnue, ni dans la
    palette ni écrite en code (« vret » pour « vert ») ; deux voies de la même couleur sur une ligne ;
    un relais qu'aucun chemin de la ligne de la voie n'atteint, ou que plusieurs atteignent ; un
    nom de relais qui ne désigne plus le même relais qu'au chargement de la liste, après une
    correction des lignes ; deux lignes du même numéro (leurs voies iraient toutes sur l'une
    d'elles).
  - **Avertissements** : une couleur donnée par son seul code, absente de la palette ; une ligne
    sans voie (peut-être en cours d'ouverture) ; des traits qui se chevauchent entre deux lignes
    proches, à l'échelle choisie (réduire l'échelle ou déplacer un point).

Fait le 06/12/2026 (le détail est dans `docs/projet.md`) :

- une liste mal écrite est refusée, avec la ligne et la colonne de l'erreur et ce que le format
  attend à cet endroit ; les voies d'avant restent. Un champ que le format n'a pas (une faute de
  frappe, « ancor ») est refusé lui aussi, avec les champs possibles ;
- une voie va sur la ligne de son numéro parmi celles qui ont un disque ; d'une ligne à l'autre,
  les voies vont de gauche à droite et, sur une ligne, elles sont dans l'ordre du fichier : c'est
  l'ordre des traits côte à côte et des couleurs autour du disque (en partant du haut). Décidé le
  06/12/2026 : le site les range par cotation croissante, mais les traits d'une branche croisent
  alors les autres là où elle part ; avec l'ordre du fichier, celui qui l'écrit les range comme sur
  le mur ;
- un clic sur une voie ou un disque ouvre les voies de la ligne, avec tout ce que la liste en dit :
  nom, ouvreur, mois d'ouverture, consignes, et le relais où finit la voie quand ce n'est pas celui
  de sa ligne ;
- les relais sont des losanges, de la même taille qu'aux autres étapes ;
- une voie dont le relais n'est atteint par aucun chemin de sa ligne, ou par plusieurs, est une
  erreur, et elle est dessinée jusqu'au relais de sa ligne en attendant. Le numéro d'une ligne
  désigne toujours son relais, même quand il est partagé avec une ligne de plus petit numéro, dont
  il porte le nom ;
- les voies d'une moulinette sont en tirets séparés par des vides, une voie bicolore en tirets qui
  alternent ses deux couleurs ;
- la taille est celle du site pour le même écart entre les lignes (l'écart habituel entre deux
  disques voisins ; le réglage « Taille », de 50 % à 200 %, est supprimé le 06/12/2026) ; les disques
  comptent dans les chevauchements, quand leurs anneaux de couleurs se touchent ;
- la liste des alertes ne s'ouvre que s'il y a quelque chose à signaler : une alerte, ou une liste
  des voies qui n'a pas pu être chargée ; sans alerte, son bouton est grisé (demandé le 06/12/2026) ;
- une couleur donnée par son seul code, absente de la palette, est un avertissement (revu le
  06/12/2026 : elle se nommait dans la liste des alertes, et comptait comme une erreur tant qu'elle
  n'avait pas de nom) ;
- les noms des relais sont recalculés d'après les lignes, et une correction des lignes peut en
  changer (un détour vers le relais d'une branche, une branche supprimée). Décidé le 06/12/2026 :
  le projet garde les noms des relais au moment où la liste est chargée, et un nom qui ne désigne
  plus le même relais est une erreur, avec le nouveau nom de l'ancien relais (plutôt que de garder
  les noms une fois donnés, plus lourd à tenir à jour à chaque correction des lignes) ;
- le projet garde le texte de la liste des voies telle qu'elle a été chargée, avec les noms des
  relais à ce moment.

**Un modèle de liste des voies** (demandé le 06/12/2026, après l'export ; contenu décidé le même
jour) : le bouton « Modèle de liste » de l'étape des voies télécharge un fichier JSON de la liste
des voies, prérempli d'après les lignes tracées, que l'utilisateur remplit puis charge :

- une voie à compléter par chemin des lignes qui ont leur disque, dans l'ordre des lignes : une par
  ligne, et une par branche ou détour, avec le nom de son relais (`"anchor": "24b"`) ; sa couleur
  est vide (`"color": ""`). Deux chemins d'une ligne qui finissent au même relais ne font qu'une
  voie. Les voies d'une ligne vont de gauche à droite, là où leurs chemins se séparent, comme le
  format le demande ;
- la première voie a tous les champs possibles, avec des valeurs d'exemple (cotation « 5c », « Nom de
  la voie », « Prénom », le mois en cours, « Consigne »), plutôt que des champs vides : une date ou
  un relais vide ferait refuser le fichier au chargement. De même, sa ligne a une consigne d'exemple
  (« Consigne de toute la ligne », dans `lines`), sauf si elle garde la sienne (ajouté à la demande
  de l'utilisateur, le même jour). Les exemples suivent la langue de l'écran. Les textes d'exemple,
  cotation comprise, sont entre crochets (`"[Nom de la voie]"`, `"[5c]"`) ; seule la date ne peut
  pas l'être, le format imposant sa forme. Un texte entre crochets resté dans une liste est une
  erreur, qui bloque l'export, pour qu'un exemple oublié ne parte pas sur le site (décidé après la
  revue de code, le même jour) ;
- le nom du mur, la palette et les consignes des lignes (celles des lignes qui existent encore) sont
  repris de la liste déjà chargée, celle du renouvellement précédent. Pour un mur nouveau : le nom
  de l'image, et une palette d'exemple de dix couleurs courantes, à corriger ;
- le fichier porte le nom de l'image (`grand-mur.routes.json`) ; chaque couleur, consigne de ligne
  et voie est sur une ligne de texte, pour copier une voie d'un coup ;
- chargé tel quel, chaque couleur vide est une erreur « couleur à choisir », et chaque exemple entre
  crochets une erreur « exemple du modèle », avec sa ligne dans le fichier : la liste de ce qui
  reste à remplir. Un nom de couleur vide est refusé dans la palette : il s'afficherait vide sur le
  site, et une couleur vide doit rester à choisir.

### 7. Enregistrement et export (étape ajoutée le 04/12/2026)

**Le projet QuickDrawn**, pour reprendre le travail plus tard (validé le 04/12/2026) :

- enregistré tout seul dans le navigateur : on ferme l'onglet, on retrouve le travail le lendemain.
  Il est perdu si on efface les données du navigateur ou si on change d'ordinateur, d'où le point
  suivant ;
- un bouton « Télécharger le projet » produit un seul fichier (`grand-mur.quickdrawn`), qui se
  rouvre dans QuickDrawn sur n'importe quel ordinateur. Il contient l'image d'origine en pleine
  résolution, donc il pèse quelques Mo ;
- il garde tout : l'image et le recadrage, les exemples et la sensibilité de la détection, chaque
  point avec son origine (trouvé par la détection ou placé à la main), les lignes, les chemins, les
  profils, les disques, les voies et leurs chemins particuliers ;
- format propre à QuickDrawn, avec des noms en anglais comme le code, et un numéro de version : si
  le format change, QuickDrawn saura encore lire les anciens projets ;
- une fois corrigé à la main, le projet d'une image d'essai devient son tracé de référence, qui sert
  à mesurer la détection sur cette image (comme le tracé de référence du plan d'essai aujourd'hui).

**Décidé le 06/12/2026, en le construisant** :

- l'écran de départ garde le choix d'un fichier (image, PDF ou projet `.quickdrawn`) et liste en
  dessous les projets enregistrés dans le navigateur, le plus récent en haut : une vignette de
  l'image, son nom, la date de la dernière modification et l'étape où on l'a laissé, avec
  « Reprendre » et « Supprimer » (qui demande confirmation). Un projet repris s'ouvre à cette étape ;
- l'enregistrement se fait une demi-seconde après chaque changement (recadrage, exemples,
  sensibilité, décisions, lignes, étape affichée), et tout de suite quand on quitte l'onglet ou
  qu'on ouvre un autre fichier. Un projet rouvert sans rien y changer garde sa date ;
- le bouton « Télécharger le projet » est en haut, à côté de « Ouvrir un autre fichier » ; le
  fichier prend le nom de l'image (`grand-mur.quickdrawn`, ou `plan-p3.quickdrawn` pour la page 3
  d'un PDF) ;
- un fichier `.quickdrawn` ouvert devient un nouveau projet du navigateur, même si ce projet y est
  déjà : les dates les distinguent, et on supprime celui qu'on ne veut plus ;
- un projet du navigateur qui ne peut plus être lu (abîmé, ou enregistré par une version plus
  récente de QuickDrawn) reste dans la liste comme « Projet illisible », avec la raison et le seul
  bouton « Supprimer » : il ne cache pas les autres ;
- si le navigateur refuse d'enregistrer un projet (stockage plein ou interdit), on y travaille quand
  même : un message invite à le télécharger pour garder le travail ;
- les historiques d'annulation ne sont pas enregistrés : ils durent tant que l'image reste ouverte ;
- le navigateur range ses données par adresse : QuickDrawn ne retrouve ses projets que s'il est
  toujours ouvert à la même adresse (par exemple `http://localhost:5173`).

**L'export pour le site** (décidé le 04/12/2026) : **un seul fichier** avec le plan et les lignes,
plus l'image (recadrée et allégée, les coordonnées du fichier s'y rapportent). Pas d'export aux
formats actuels (`plan.json`, CSV des voies) : l'utilisateur adapte l'extension du site pour qu'elle
lise ce fichier. Son format est décrit dans `docs/format-plan.md`, comme celui de la liste des
voies, pour servir de référence à cette adaptation.

**La liste des voies part telle quelle dans l'archive** (proposé par l'utilisateur et décidé le
06/12/2026, à la place de « les voies ne sont pas exportées », décidé le même jour) : les lignes ne
changent presque jamais, alors que les voies changent à chaque renouvellement. QuickDrawn ne
transforme donc pas les voies : l'archive emporte la liste chargée à l'étape des voies, telle
quelle (`routes.json`, au format de `docs/format-voies.md`), et c'est le site qui dessine les voies
sur le plan d'après les lignes exportées. Le site reçoit ainsi en une fois des lignes et des voies
vérifiées ensemble. On refait l'export à chaque renouvellement des voies. Sans liste chargée,
l'archive n'a que le plan et l'image.

**Le contenu de l'export** (décidé le 06/12/2026) :

- **les points numérotés** : chaque dégaine et chaque relais une seule fois, avec un numéro et sa
  place ; un chemin de ligne est la suite des numéros de ses points, du bas vers le relais. Le nom
  d'un relais (« 24 », « 24b ») est écrit une fois, sur son point (décidé le 06/12/2026 : écrit
  dans chaque chemin, il se confondait avec un numéro de point). Deux chemins qui passent par le
  même tronçon ont les deux mêmes numéros : le site trouve les tronçons communs sans calcul ;
- **les disques sont des points** comme les autres, de genre `disc` (proposé par l'utilisateur et
  décidé le 06/12/2026) : chaque chemin part du disque de sa ligne. Un tronçon est alors toujours
  entre deux numéros qui se suivent, celui du disque compris, sans règle à part pour lui ;
- pour chaque ligne : son numéro, si c'est une moulinette, et ses chemins ;
- **les profils** : la liste des profils du mur (numéro, nom, angle) et, pour chaque chemin, le
  profil de chacun de ses tronçons, du disque au relais (`null` pour un tronçon sans profil). Le site
  en déduit le profil de chaque voie d'après le chemin qu'elle suit ;
- **pas de tailles** pour les disques et les traits : le site les déduit de l'écart entre les
  disques, qu'il mesure lui-même ; QuickDrawn vérifie les chevauchements à ces mêmes tailles ;
- le tronçon qui part d'un disque est celui de sa ligne : deux moulinettes au même relais ont
  chacune le leur, à l'étape des profils comme dans l'export (défaut de l'étape 5, corrigé le
  06/12/2026). Limite acceptée : quand on fusionne deux lignes et que la ligne gardée est celle du
  haut, le tronçon qui partait du disque de celle du bas perd son profil ; « Il reste … tronçons
  sans profil » le signale ;
- **l'image en pleine largeur**, celle de l'image d'origine recadrée et redressée, en WebP de
  qualité 85 % (environ 410 Ko pour le plan d'essai, 3788 px de large) : elle reste nette quand on
  l'agrandit sur téléphone ;
- une erreur des lignes bloque l'export (une ligne sans relais, deux lignes du même numéro), comme
  une erreur de la liste des voies chargée, qui part dans l'archive (revu le 06/12/2026 : elles ne
  le bloquaient plus quand les voies n'étaient pas exportées) ; les avertissements de la liste ne le
  bloquent pas ;
- une ligne qui finit sur un relais proposé par le tracé (en pointillé orange), que personne n'a
  validé, bloque aussi l'export, avec son numéro (décidé le 06/12/2026, après la revue de code) :
  c'est une supposition, et le site y ferait finir des voies. Une dégaine douteuse ne le bloque
  pas : la détection l'a au moins vue ;
- une ligne dont le disque ou un point sort de l'image exportée bloque aussi l'export, avec son
  numéro (décidé le 06/12/2026, après la revue de code) : le site ne la dessinerait pas en entier.
  Par exemple, un disque placé tout seul sous la première dégaine, avec un cadre serré en bas du
  mur, ou un point ajouté à la main avant un recadrage plus serré. On élargit alors le cadre, ou on
  déplace le disque ou le point : le message propose les deux ;
- une image recadrée de plus de 16 383 pixels de côté bloque aussi l'export (décidé le 06/12/2026,
  après la revue de code) : le format WebP n'en écrit pas de plus grande. Le message donne sa taille
  et propose de resserrer le cadre, ou d'ouvrir une image plus petite. La réduire sans rien dire
  aurait changé toutes les places du plan ;
- une couleur donnée par son seul code n'est plus nommée dans QuickDrawn, où ce nom n'irait plus
  jusqu'au site : un avertissement invite à l'ajouter à la palette de la liste des voies.

**L'image de l'export est en WebP** (décidé le 06/12/2026), comme le `plan.webp` actuel du site :
QuickDrawn la produit au moment de l'export, à partir de l'image d'origine gardée dans le projet, avec
le recadrage et la rotation appliqués, en pleine largeur et de qualité 85 % (voir plus haut).

**Fait le 06/12/2026** : le bouton « Exporter les fichiers » (libellé choisi le 06/12/2026 ; il
remplace « Exporter les lignes » depuis que l'archive emporte aussi la liste des voies), en haut à
côté de « Télécharger le projet », télécharge une archive qui porte le nom de l'image,
`grand-mur.zip`, avec le plan, `plan.json`, l'image, `plan.webp`, et la liste des voies chargée,
`routes.json`. Les numéros des points et des profils sont donnés à l'export (de 1 à leur nombre) :
ils ne durent que le temps d'un export. Dans le plan, chaque profil, chaque ligne et chaque point
est sur une ligne de texte, pour comparer deux exports ligne à ligne. Quand une erreur des lignes
bloque l'export, un message la dit et renvoie à l'étape « Lignes » ; quand c'est une erreur de la
liste des voies, il renvoie aux alertes de l'étape « Voies ». Le message suit les corrections
(décidé le 06/12/2026, après la revue de code) : il change avec ce qui bloque encore l'export, et
disparaît dès que plus rien ne le bloque, sans qu'il faille cliquer de nouveau. Il s'affiche à part
des autres messages (un enregistrement dans le navigateur qui échoue, par exemple), qui ne
l'effacent pas. L'exemple publié
`input/plan.quickdrawn`, avec sa liste `input/plan.routes.json`, est exporté dans `output/`.

**Une seule archive `.zip`** (décidé le 06/12/2026, après la revue de code) : deux fichiers
téléchargés l'un après l'autre pouvaient se séparer. Le navigateur renomme sans rien dire une image
déjà présente dans le dossier de téléchargement (`plan(1).webp`), et le plan désignait alors celle
de l'export précédent ; Chrome demande aussi l'autorisation pour deux téléchargements. Les fichiers
de l'archive ont toujours les mêmes noms, pour que le site les trouve. QuickDrawn écrit l'archive
lui-même, sans compression (l'image l'est déjà) et sans nouvelle dépendance.

**L'export suit les lignes à jour** (décidé le 06/12/2026) : le bouton est à toutes les étapes,
mais seule l'étape « Lignes » adapte les lignes au cadre et à la détection, dès qu'on l'ouvre.
Quand le cadre ou la détection ont changé depuis, l'export est refusé : « Le cadre ou la détection
ont changé depuis le tracé des lignes : ouvrez l'étape « Lignes » pour les mettre à jour, puis
exportez. » Le message disparaît dès que l'étape « Lignes » a mis les lignes à jour. Revenir au
même cadre ou à la même détection (avec « Annuler ») rend l'export de nouveau possible. À l'inverse,
annuler à l'étape « Lignes » la mise à jour qu'elle vient de faire rend l'export de nouveau refusé :
elle la refait quand on y revient (revu le 06/12/2026, après la revue de code). Le message le dit
alors : « Les lignes ne suivent pas le cadre ou la détection actuels : leur mise à jour n'est pas
finie, ou elle a été annulée. Pour la refaire, rétablissez-la, ou quittez l'étape « Lignes » et
revenez-y. » Une annulation qui remet des lignes que la détection actuelle laisserait telles
quelles les garde à jour (corrigé le 06/12/2026, après la seconde revue de code) : annuler un
déplacement de point fait avant une mise à jour qui n'a rien changé ne bloque pas l'export. Tant
que l'étape n'a pas lu les points de la détection (le temps de les lire, ou après un échec), une
annulation marque les lignes « pas à jour » : la lecture finie, elle les remet à jour ; après un
échec, il faut quitter l'étape et y revenir. Le projet garde si ses lignes sont à jour. Les étapes « Profils » et « Voies » montrent, elles aussi, les lignes telles qu'elles
étaient au dernier passage à l'étape « Lignes ».

**Une image du tracé** (validé le 04/12/2026) : un bouton « Exporter une image » produit le plan
avec, par-dessus, les lignes, leurs numéros et les disques, et les voies en couleur côte à côte si la
liste des voies est chargée. Pour l'imprimer ou l'afficher dans la salle, près du tableau des voies.

## Choix techniques

Décidé :

- TypeScript, pour la lisibilité. Tout tourne dans le navigateur.
- **Svelte** pour l'interface (décidé le 04/12/2026), sans SvelteKit : des composants qui
  ressemblent à du HTML et se mettent à jour seuls quand une valeur change (curseur de sensibilité,
  liste des lignes…). **Vite** traduit le TypeScript et le Svelte en JavaScript : pendant le
  développement (page rechargée à chaque modification), et à la construction du site final, qui ne
  contient que du HTML, du CSS et du JavaScript ordinaires.
- Code **clair, concis et explicite** (décidé le 04/12/2026) : des noms complets, une fonction par
  tâche, pas de code inutile, TypeScript strict, pas de nombre magique, aucune erreur passée sous
  silence.
- Code et commentaires du code en anglais. Documentation (`.md`) en français, sauf le `README`.
- **Le `README` en deux langues** (décidé le 04/12/2026) : `README.fr.md` en français, court (ce
  qu'est QuickDrawn, où en est le projet, installation, documentation, licence), et `README.md`, sa
  traduction anglaise, que GitHub affiche sur la page du dépôt. Les deux disent la même chose, se
  renvoient l'un à l'autre et se modifient ensemble. Le détail (dossiers, origine du projet,
  exigences) est dans `docs/projet.md`, en français.
- Code sur GitHub, dans un dépôt public, sous **licence GPL version 3** : n'importe qui peut le
  réutiliser, mais une version modifiée et diffusée doit rester libre, sous la même licence. Le
  fichier `LICENSE` sera ajouté à la publication.
- Ni Svelte ni Vite ne demandent de serveur qui fasse tourner du code : QuickDrawn construit n'est
  fait que de fichiers (HTML, CSS, JavaScript). Vite fait tourner un petit serveur sur l'ordinateur,
  seulement pour les servir au navigateur.
- **QuickDrawn tourne seulement en local**, sur l'ordinateur (décidé le 04/12/2026) : il n'est mis
  en ligne nulle part, ni sur GitHub Pages ni sur le site du club. Le code est sur GitHub, mais pas
  l'application. Node.js est donc installé sur l'ordinateur qui s'en sert (avec asdf), pour
  construire QuickDrawn et le lancer. La façon de le lancer (une commande qui ouvre le navigateur,
  ou un seul fichier HTML qu'on ouvre d'un double clic) se décidera en construisant.
- **pdf.js** (le lecteur de PDF de Mozilla, licence Apache 2.0, compatible avec la GPL v3) pour les
  PDF : vignettes des pages, extraction d'une image à sa pleine résolution, dessin d'une page faite
  de traits. Environ 1 Mo, chargé seulement à l'ouverture d'un PDF (décidé le 04/12/2026).
- **La détection écrite par nous, en TypeScript** (décidé le 04/12/2026) : comparer l'image aux
  exemples cliqués et garder ce qui leur ressemble assez. Elle tourne en arrière-plan (un
  « worker ») : pendant le calcul sur une grande image, l'écran ne se fige pas. **OpenCV.js**
  (bibliothèque de vision, environ 9 Mo, licence compatible) seulement si les photos l'exigent, et
  alors chargé seulement pour elles.
- **L'enregistrement des projets** (décidé le 06/12/2026) : dans la base de données du navigateur
  (IndexedDB), car l'image pèse plusieurs Mo ; l'image n'y est écrite qu'une fois, le reste après
  chaque changement. Le fichier `.quickdrawn` est un texte JSON : le nom du format, son numéro de
  version, le travail, puis l'image en base64 (un tiers plus lourde qu'en binaire, mais sans outil
  en plus). À l'ouverture, chaque valeur est vérifiée : un fichier abîmé est signalé avec l'endroit
  de la valeur fausse (`wall.points[3].centre.x`), un projet d'une version plus récente demande de
  mettre QuickDrawn à jour. Les projets du navigateur passent par la même lecture : un changement de
  format se traitera à un seul endroit, pour les fichiers comme pour le navigateur. Le format
  repart de la version 1 le 06/12/2026 (décision de l'utilisateur) : les changements faits pendant
  le développement ne comptent pas, et les projets enregistrés avant ne s'ouvrent plus.
- **Le moteur séparé de l'interface** (décidé le 04/12/2026) : la détection, le regroupement en
  lignes, les chemins, la lecture et l'écriture des fichiers sont du TypeScript qui ne sait rien de
  l'écran ; l'interface (Svelte) affiche et transmet les clics. Le moteur se teste avec **Vitest**,
  **sur cet ordinateur seulement** : une commande lance la détection sur chaque image qui a un tracé
  de référence dans `_exemples/` et compte les dégaines et relais trouvés, manqués et en trop (avec
  une tolérance de quelques pixels). Aucun test ne tourne sur GitHub, et pas d'images d'essai
  fabriquées pour lui. Les fichiers de test restent dans le dépôt avec le code ; sans `_exemples/`,
  ils ne trouvent rien à tester.
- **L'interface en français et en anglais dès le départ** (décidé le 04/12/2026) : aucun texte
  n'est écrit directement dans l'écran ; chacun a un nom (`detection.sensitivity`) et se trouve dans
  deux fichiers, `fr.ts` et `en.ts`. TypeScript signale un texte oublié dans une langue. La langue
  suit celle du navigateur, et un bouton FR / EN permet d'en changer (choix gardé). L'anglais sert à ceux qui
  trouveront le code sur GitHub (d'autres clubs).
- Tout dossier hors git a un nom qui commence par `_` (règle `_*/` du `.gitignore`). Seuls les
  dossiers dont un outil impose le nom (`node_modules/`, `.idea/`…) y échappent.

## Les images d'essai

Les essais portent sur des images variées, rangées dans `_exemples/` et décrites dans
`_exemples/LISEZMOI.md` : un plan de salle en PNG et en PDF, avec son tracé validé, des photos de
murs de face, de côté, d'en haut, au grand angle, et des captures d'écran.

- **Les photos sont beaucoup plus difficiles que les plans.** Les dégaines y font quelques pixels,
  la perspective est forte, et elles se perdent parmi des centaines de prises, des cordes et des
  personnes. Il faut attendre moins d'automatique sur une photo, et plus de retouches. Les photos
  d'origine, en pleine résolution, aideront beaucoup.
- Sur une photo, les cordes pendues aux relais sont un bon indice de l'emplacement des lignes.
- **Premiers essais sur deux photos** (06/12/2026), le moteur lancé directement : sur un mur vu de
  face, les colonnes de dégaines sont trouvées et suivies, mais des bouts de corde et des bords de
  prises passent pour des dégaines, et les dégaines d'un pan de couleur foncée sont manquées ; sur
  un mur vu de côté, en forte perspective, presque rien n'est trouvé (dégaines penchées, de taille
  changeante). Aucun réglage de la sensibilité ne sépare les vraies dégaines des fausses. Pistes
  pour plus tard : comparer en couleur plutôt qu'en gris, des conseils de prise de vue (de face, de
  loin, en pleine résolution, un pan par photo), puis la tolérance aux dégaines penchées ou la
  correction de la perspective. Les photos attendent la fin des étapes 5 à 7 (décidé le 06/12/2026).
- Chaque image corrigée à la main dans QuickDrawn deviendra une nouvelle référence pour mesurer la
  détection.

**Décidé le 04/12/2026** : on ne publie pas les images d'essai et d'apprentissage (`_exemples/`), ni
le code venu du site du club (`_existant/`), ni leur description. Ces deux dossiers restent
**seulement sur cet ordinateur**, hors git : ils n'ont ni historique ni sauvegarde. Le dépôt public
ne contiendra que le code de QuickDrawn et sa documentation.

## Questions ouvertes

Restent à décider en construisant, avec des essais que l'utilisateur regarde :

- le détail des gestes de l'étape 4 ;
- la façon de lancer QuickDrawn sur l'ordinateur : une commande qui ouvre le navigateur, ou un seul
  fichier HTML qu'on ouvre d'un double clic. Elle doit garder la même adresse d'une fois sur
  l'autre, pour que le navigateur retrouve les projets enregistrés (étape 7).
