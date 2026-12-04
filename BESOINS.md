# Besoins

Ce que doit faire QuickDrawn, d'après la description du 04/12/2026, vérifiée et complétée, puis les
réponses du même jour : toutes les propositions ont été validées ou tranchées le 04/12/2026. Ce qui
reste à décider est rassemblé à la fin, dans « Questions ouvertes ».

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
- Les profils portent les noms du site : **dalle, vertical, dévers, dévers+**. La liste est réglable
  pour chaque mur ; celle du site est la liste par défaut (validé le 04/12/2026). Chaque profil a un
  nom français, un nom anglais et un angle : dalle (slab) −18°, vertical (vertical) 0°, dévers
  (overhang) 16°, dévers+ (steep overhang) 42°. L'angle sert au petit dessin du profil et à ranger
  les profils du moins raide au plus raide (filtre et tri « profil max » du site). Une autre salle
  peut en ajouter (« toit », 80°) ou en renommer.
- Le profil appartient au mur plutôt qu'à la voie (décidé le 04/12/2026). On découpe chaque ligne en tronçons
  (entre deux dégaines) et on donne un profil à chaque tronçon. Le profil d'une voie s'en déduit, y
  compris quand elle finit sur le relais d'une branche. Dans la salle du club, les voies d'une même
  ligne ont toujours le même profil.
- Les lignes sont numérotées de gauche à droite par défaut, comme dans la salle du club (validé le
  04/12/2026). Le sens (de gauche à droite ou de droite à gauche) et le premier numéro (1 par défaut ;
  27 pour un deuxième mur qui suit) sont réglables. On peut renuméroter à la main ensuite.

## Les voies

**Décidé le 04/12/2026 :**

- QuickDrawn trace **le chemin de chaque voie**. Par défaut, une voie suit sa ligne jusqu'au relais
  qui porte le numéro de la ligne. Les cas particuliers se corrigent à la main dans QuickDrawn : une
  voie qui finit sur le relais d'une branche (24b), ou qui passe par une dégaine de la ligne voisine
  et finit sur un autre relais.
- QuickDrawn sert **à chaque renouvellement des voies** : on rouvre le projet du mur, on charge la
  nouvelle liste des voies, on vérifie les chemins, on exporte.
- La liste des voies passe du CSV à un fichier **JSON**, avec toutes les informations du CSV. Elle
  ne donne que le **numéro de ligne** de chaque voie, sans numéro de relais : le relais se règle dans
  QuickDrawn, pour les seuls cas particuliers.
- **La liste des voies est écrite par l'utilisateur**, dans notre format, décrit dans
  **`docs/format-voies.md`**. Le CSV actuel du club a été converti dans `_exemples/`, avec l'outil
  `tools/csv_to_routes.py`.
- La **couleur** peut s'écrire de plusieurs façons : un nom de la palette (« rouge »), un code
  hexadécimal (« #d22027 »), ou deux couleurs pour une **voie bicolore** (même si la salle du club
  n'en a pas).
- **Un seul fichier pour le site** : le plan, les voies et leurs chemins ensemble (le chemin d'une
  voie renvoie aux points du plan : séparés, ils risqueraient de se désaccorder), plus l'image.

**Trois niveaux** (décidé le 04/12/2026) :

| Niveau | Contenu | Change… |
|---|---|---|
| 1. points fixes | les disques, les dégaines, les relais, chacun enregistré une seule fois | presque jamais |
| 2. lignes | numéro, disque, et un ou plusieurs chemins : les dégaines du bas vers le haut, puis le relais | rarement |
| 3. voies | chargées depuis la liste des voies, puis rattachées à leur ligne | tous les quelques mois |

Une **déviation** est un chemin de plus sur la même ligne (décidé le 04/12/2026), plutôt qu'une nouvelle
ligne « 5a » : le numéro et le disque restent ceux du mur, le disque montre toutes les voies qui en
partent, et la liste des voies n'a besoin que du numéro de ligne. Le premier chemin est celui par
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
et prend le chemin par défaut. Pour un cas particulier, on lui choisit un autre chemin dans
QuickDrawn.

- Une voie est reconnue par sa ligne et sa couleur (une seule voie d'une couleur sur une ligne, comme
  sur le site). C'est ce qui permet de lui garder son chemin quand on recharge la liste ; une voie
  nouvelle repart sur le chemin par défaut.
- Le **profil** n'est pas dans la liste des voies : il se règle dans QuickDrawn, **sur la ligne**,
  tronçon par tronçon, et chaque voie en hérite le long de son chemin (décidé le 04/12/2026). Une
  voie déviée prend le profil des tronçons de la ligne voisine qu'elle emprunte.
- La partie `lines` de la liste des voies (consignes de toute une ligne, comme « Laissez la
  moulinette ») est gardée (décidé le 04/12/2026).
- La **consigne de la ligne** (« Laissez la moulinette ») va avec la ligne, plus avec chaque voie.
- La palette (nom → code), comme le `couleurs.json` du site, accompagne la liste : chaque salle a la
  sienne. Une couleur donnée par son seul code, absente de la palette : au chargement, QuickDrawn
  demande son nom (« turquoise ») et l'ajoute à la palette du projet, sans le redemander ensuite ;
  l'export pour le site contient ce nom, affiché dans la liste des voies et lu à voix haute pour les
  lecteurs d'écran (validé le 04/12/2026).
- Une voie bicolore (`["noir", "blanc"]`) est dessinée en tirets alternant les deux couleurs, à la
  place et de la largeur d'un trait ordinaire, avec le même liseré blanc ; sa part de l'anneau du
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
  image de 1700 px où deux lignes voisines sont à environ 50 px). Sur l'image d'un autre mur, plus
  grande ou aux lignes plus serrées, ces tailles ne conviendraient pas. QuickDrawn calcule une
  échelle d'après l'écart habituel entre deux lignes voisines ; toutes les tailles en découlent. On
  l'ajuste à l'œil dans l'aperçu, et elle est écrite dans le fichier exporté pour le site. Pour le
  mur du club, elle retombe sur les tailles actuelles.

**L'extension du site sera adaptée** pour lire ce que QuickDrawn exporte (plan, voies, chemin de
chaque voie, décalage par tronçon, échelle). L'utilisateur s'en charge, dans une session ouverte dans
le dossier du site. QuickDrawn n'exporte pas les fichiers actuels (décidé le 04/12/2026).

## Les étapes

**À chaque étape, on peut annuler ses actions et les rétablir** (demandé le 04/12/2026). Chaque étape a
son propre historique (décidé le 04/12/2026) : on annule toujours ce qu'on voit, et revenir à une
étape précédente ne défait rien de la suivante. Ctrl+Z annule, Ctrl+Y ou Ctrl+Maj+Z rétablit, et
les boutons « Annuler » et « Rétablir » ouvrent la barre d'outils de chaque étape. Un geste continu
compte pour une seule action : glisser un curseur, lui donner plusieurs crans de molette, tirer un
bord du cadre. Le zoom, la place de la vue et le genre choisi ne sont pas des actions : ils ne
s'annulent pas. Chaque étape garde ses 100 dernières actions, tant que l'image reste ouverte.

### 1. Ouverture du fichier

- Les navigateurs lisent seuls le JPEG, le PNG, le WebP, l'AVIF, le GIF et le BMP. Le PDF se lit
  avec pdf.js (l'outil de Mozilla). Le HEIC (photos d'iPhone) et le TIFF demandent un module en plus,
  chargé seulement quand il sert.
- Plusieurs images dans un fichier (pages d'un PDF, TIFF à plusieurs pages) : on affiche une vignette
  par page ou par image, et on clique sur celle à traiter. Un projet = une image = un mur ; pour une
  autre page du même PDF, on ouvre un second projet (validé le 04/12/2026).
- Quand une page de PDF contient une grande image, comme le plan d'essai du constructeur, on extrait
  cette image telle quelle, à sa pleine résolution (3941 px de large au lieu des 1700 de
  `plan-salle.png`), sans cadre ni cartouche ; sinon (plan dessiné en traits), on dessine la page. La pleine résolution sert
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
- Réutiliser les réglages d'un autre projet : un bouton « reprendre les réglages d'un autre projet »
  propose les projets enregistrés dans le navigateur ; QuickDrawn reprend leurs exemples (petites
  images découpées autour des points entourés) et sensibilité, et lance la détection.
  Utile pour une nouvelle image du même mur ou d'un mur de la même salle ; ne marche bien qu'entre
  images qui se ressemblent (validé le 04/12/2026).
- **Plus tard, si ce n'est pas trop complexe** : lire des lignes déjà dessinées sur un plan, comme
  les pointillés verts d'un modèle 3D de salle (une des captures d'essai).

### 4. Regroupement en lignes (étape ajoutée, validée le 04/12/2026)

Automatique, puis vérifié par les corrections manuelles :

1. relier les dégaines en colonnes, de bas en haut : chacune à la plus proche au-dessus d'elle, en
   suivant la direction de la colonne (lignes courbes, comme les lignes 12 à 18 du plan d'essai) ;
2. rattacher chaque relais à la colonne qui monte vers lui ; un relais sans colonne devient une
   moulinette ;
3. repérer les déviations : deux relais qui tirent sur la même colonne donnent un chemin par défaut
   et une déviation (comme la 24b) ;
4. numéroter les lignes selon le réglage (sens, premier numéro) ;
5. placer les disques sous la dégaine la plus basse de chaque ligne, écartés s'ils se touchent.

À faire au début de cette étape (décidé le 04/12/2026) : les relais sont alignés en haut du mur et
les dégaines forment des colonnes. On s'en servira pour garder un point douteux aligné avec
d'autres, et pour reclasser en relais un point trouvé en haut d'une colonne.

C'est ce qui est fait à la main aujourd'hui dans `_existant/plan-reglages.json`.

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

### 6. Corrections manuelles

Ce qu'on doit pouvoir faire (liste validée le 04/12/2026 ; le détail des gestes se décidera en
construisant l'écran, avec des essais que l'utilisateur regarde) :

- **points** : ajouter une dégaine ou un relais (un clic à l'endroit voulu), déplacer un point (on le
  fait glisser, les traits suivent), supprimer un point (sélection, puis Suppr) ;
- **lignes** : rattacher une dégaine à une autre ligne, couper une ligne en deux, fusionner deux
  lignes, faire d'une ligne une moulinette, déplacer un disque, renuméroter ;
- **chemins** : ajouter une déviation (partir d'une dégaine de la ligne, cliquer les points suivants
  jusqu'à un relais), choisir le chemin d'une voie particulière ;
- **profils** : choisir le profil d'un morceau de ligne ;
- **partout** : annuler et rétablir (Ctrl+Z, Ctrl+Y), zoomer à la molette et faire glisser l'image.

### 7. Les voies

- Charger la liste des voies (le fichier JSON, voir `docs/format-voies.md`). QuickDrawn signale les
  erreurs d'écriture avec le numéro de la ligne fautive.
- Les voir côte à côte et en couleur sur le plan, avec les disques, comme sur le site.
- Corriger à la main le chemin des cas particuliers : choisir la voie, puis cliquer ses points
  (dégaines, relais).
- Une **liste d'alertes**, après le chargement de la liste des voies et avant l'export (validé le
  04/12/2026). Un clic sur une alerte montre l'endroit concerné sur le plan.
  - **Erreurs**, qui bloquent l'export (le site afficherait un résultat faux) : une voie sur une
    ligne qui n'existe pas (ligne 27 sur un mur de 26 lignes) ; une couleur inconnue, ni dans la
    palette ni écrite en code (« vret » pour « vert ») ; deux voies de la même couleur sur une ligne ;
    une voie dont le chemin passe par un point supprimé depuis.
  - **Avertissements**, qui n'empêchent pas d'exporter : une ligne sans voie (peut-être en cours
    d'ouverture) ; des traits qui se chevauchent entre deux lignes proches, à l'échelle choisie
    (réduire l'échelle ou déplacer un point).

### 8. Enregistrement et export (étape ajoutée le 04/12/2026)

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
  à mesurer la détection sur cette image (comme `_exemples/plan-salle.json` aujourd'hui).

**L'export pour le site** (décidé le 04/12/2026) : **un seul fichier** avec le plan, les voies et
leurs chemins, plus l'image (recadrée et allégée, les coordonnées du fichier s'y rapportent). Pas
d'export aux formats actuels (`plan.json`, CSV des voies) : l'utilisateur adapte l'extension du site
pour qu'elle lise ce fichier. Son format sera décrit dans `docs/`, comme celui de la liste des voies,
pour servir de référence à cette adaptation.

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
- Chaque image corrigée à la main dans QuickDrawn deviendra une nouvelle référence pour mesurer la
  détection.

**Décidé le 04/12/2026** : on ne publie pas les images d'essai et d'apprentissage (`_exemples/`), ni
le code venu du site du club (`_existant/`), ni leur description. Ces deux dossiers restent
**seulement sur cet ordinateur**, hors git : ils n'ont ni historique ni sauvegarde. Le dépôt public
ne contiendra que le code de QuickDrawn et sa documentation.

## Questions ouvertes

Aucune proposition en attente. Restent à décider en construisant, avec des essais que
l'utilisateur regarde :

- le détail des gestes des corrections manuelles (étape 6) ;
- le format du fichier exporté pour le site, à décrire dans `docs/` pour adapter l'extension
  (étape 8) ;
- la façon de lancer QuickDrawn sur l'ordinateur : une commande qui ouvre le navigateur, ou un seul
  fichier HTML qu'on ouvre d'un double clic.
