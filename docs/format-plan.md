# Le plan exporté pour le site

Le bouton « Exporter les fichiers », en haut de l'écran, produit une archive `.zip` qui porte le nom
de l'image ouverte (`grand-mur.zip`, ou `plan-p3.zip` pour la page 3 d'un PDF). Elle contient,
toujours sous les mêmes noms :

- `plan.json`, le plan et ses lignes ;
- `plan.webp`, l'image du mur ;
- `routes.json`, la liste des voies chargée à l'étape « Voies », telle quelle, au format décrit
  dans `format-voies.md`. Il n'y est que si une liste est chargée.

Réunis dans une archive, ces fichiers ne peuvent pas être séparés, ni renommés l'un sans l'autre.
C'est ce que l'extension du site lit pour afficher le topo. Ce document décrit `plan.json`, pour
adapter l'extension.

Format **version 1**, décidé le 06/12/2026 ; les commentaires y sont depuis le 07/12/2026, dans un
champ facultatif, que le site peut ignorer. Le même jour, les lignes y sont décrites par leurs
longueurs (`pitches`), pour les grandes voies, à la place de leurs chemins.

Un exemple complet est dans le dépôt : `output/plan.json`, `output/plan.webp` et
`output/routes.json`, le contenu de l'archive exportée du projet `input/plan.quickdrawn` (un mur
inventé, avec une branche, un relais commun à deux lignes, une moulinette, des jalons, des
commentaires et trois grandes voies : la ligne 2, de deux longueurs ; les lignes 4 et 5, côte à
côte, de deux et trois longueurs, qui partagent la deuxième ; la ligne 6, de deux longueurs, avec
une variante de la deuxième), avec sa liste des voies `input/plan.routes.json`.

## Ce qu'il contient, et ce qu'il ne contient pas

Le plan contient ce qui change rarement : les lignes, leurs longueurs et les profils de leurs
tronçons, et les commentaires écrits sur les lignes et sur leurs points. Les profils sont
facultatifs : un mur sans profil s'exporte, avec une liste `profiles` vide et `null` pour chaque
tronçon. **Les voies n'y sont pas** : elles changent à chaque renouvellement, et elles sont dans
`routes.json`, que Quickdrawn ne transforme pas ; le site les dessine lui-même le long des longueurs,
qui ont le même nom dans les deux fichiers.
Il n'y a pas non plus de tailles : le site les déduit de l'écart entre les disques, qu'il mesure,
et, comme Quickdrawn, ne dessine jamais un disque plus grand qu'une taille fixe à l'écran (voir
`projet.md`, « Les voies »).

L'export est refusé pour une erreur des lignes : aucune ligne tracée, une ligne sans relais, une
ligne qui finit sur un relais proposé par le tracé et pas encore validé, deux lignes du même
numéro, une ligne dont le disque ou un point sort de l'image exportée (un cadre trop serré, par
exemple). Un message le dit, et la correction se fait à l'étape « Lignes », ou, pour ce qui sort de
l'image, en élargissant le cadre. Il l'est aussi quand le cadre ou la détection ont changé depuis
le dernier passage à l'étape « Lignes » : c'est elle qui met les lignes à jour, dès qu'on l'ouvre.
Il l'est quand la liste des voies chargée a une erreur (une voie sur une longueur qui n'existe pas,
une couleur inconnue…) : elle est dans les alertes de l'étape « Voies ». Ses avertissements (une
couleur sans nom, une longueur sans voie, des voies qui se chevauchent) ne l'empêchent pas. Il l'est
enfin quand l'image recadrée dépasse 16 383 pixels de côté, la plus grande que le format WebP
puisse écrire.

## Un exemple

Un petit mur de cinq lignes : la ligne 1 a une branche (son relais `1b`), les lignes 2 et 3 montent
au même relais, la ligne 4 est une moulinette, et la ligne 5 une grande voie de deux longueurs, avec
le relais `5-1` entre les deux. La ligne 4 et une dégaine de la ligne 2 ont un commentaire.

```json
{
  "format": "quickdrawn-plan",
  "version": 1,
  "image": {"file":"plan.webp","width":440,"height":700},
  "profiles": [
    {"id":1,"label":"dalle","angle":-5},
    {"id":2,"label":"vertical","angle":0},
    {"id":3,"label":"dévers","angle":20}
  ],
  "lines": [
    {"id":1,"disc":1,"pitches":["1","1b"]},
    {"id":2,"disc":8,"pitches":["2"]},
    {"id":3,"disc":13,"pitches":["3"]},
    {"id":4,"disc":17,"pitches":["4"],"comment":"Corde en place pour les cours"},
    {"id":5,"disc":19,"pitches":["5.1","5.2"]}
  ],
  "pitches": [
    {"id":"1","points":[2,3,4,5],"profiles":[2,3,3]},
    {"id":"1b","points":[2,3,6,7],"profiles":[2,3,null]},
    {"id":"2","points":[9,10,11,12],"profiles":[1,2,2]},
    {"id":"3","points":[14,15,16,12],"profiles":[2,2,2]},
    {"id":"4","points":[18],"profiles":[]},
    {"id":"5.1","points":[20,21,22],"profiles":[2,2]},
    {"id":"5.2","points":[22,23,24],"profiles":[3,3]}
  ],
  "points": [
    {"id":1,"kind":"disc","at":[60,640]},
    {"id":2,"kind":"quickdraw","at":[58,560]},
    {"id":3,"kind":"quickdraw","at":[60,440]},
    {"id":4,"kind":"quickdraw","at":[57,320]},
    {"id":5,"kind":"anchor","name":"1","at":[60,90]},
    {"id":6,"kind":"quickdraw","at":[95,300]},
    {"id":7,"kind":"anchor","name":"1b","at":[105,85]},
    {"id":8,"kind":"disc","at":[140,642]},
    {"id":9,"kind":"quickdraw","at":[140,560]},
    {"id":10,"kind":"quickdraw","at":[142,440],"comment":"Maillon usé, à changer"},
    {"id":11,"kind":"quickdraw","at":[139,320]},
    {"id":12,"kind":"anchor","name":"2","at":[180,95]},
    {"id":13,"kind":"disc","at":[220,640]},
    {"id":14,"kind":"quickdraw","at":[220,560]},
    {"id":15,"kind":"quickdraw","at":[221,440]},
    {"id":16,"kind":"quickdraw","at":[218,320]},
    {"id":17,"kind":"disc","at":[300,641]},
    {"id":18,"kind":"anchor","name":"4","at":[300,92]},
    {"id":19,"kind":"disc","at":[380,640]},
    {"id":20,"kind":"quickdraw","at":[380,560]},
    {"id":21,"kind":"quickdraw","at":[381,470]},
    {"id":22,"kind":"anchor","name":"5-1","at":[380,380]},
    {"id":23,"kind":"quickdraw","at":[378,250]},
    {"id":24,"kind":"anchor","name":"5","at":[380,90]}
  ]
}
```

Chaque profil, chaque ligne, chaque longueur et chaque point est écrit sur une ligne de texte : le
fichier se lit facilement, et deux exports d'un même mur se comparent ligne à ligne.

## Les places

Une place s'écrit `[x, y]` : en pixels de l'image exportée (le `.webp`), depuis son coin en haut à
gauche, x vers la droite et y vers le bas, en nombres entiers. C'est le centre de ce qui est placé :
la dégaine, le jalon, le relais ou le disque. Toutes les places sont dans l'image, bords compris :
sinon, l'export est refusé.

## Le contenu

### En tête du fichier

| Champ | Contenu |
|---|---|
| `format` | toujours `"quickdrawn-plan"` : il distingue ce fichier de tout autre |
| `version` | toujours `1` ; si le format change, ce numéro augmente, et le site ne lit que les versions qu'il connaît |
| `image` | l'image du mur, à côté du plan dans l'archive : son nom (`file`, toujours `"plan.webp"`), sa largeur (`width`) et sa hauteur (`height`) en pixels |
| `profiles` | les profils du mur |
| `lines` | les lignes |
| `pitches` | les longueurs des lignes |
| `points` | les disques, les dégaines, les jalons et les relais des lignes |

### `image` : l'image du mur

L'image ouverte dans Quickdrawn, recadrée et redressée comme à l'étape « Recadrage », à sa pleine
résolution, en WebP de qualité 85 % : elle reste nette quand on l'agrandit sur un téléphone. Toutes
les places du fichier s'y rapportent.

### `profiles` : les profils

Les profils créés à l'étape « Profils », du moins raide au plus raide ; la liste est vide pour un
mur sans profil :

| Champ | Contenu |
|---|---|
| `id` | son numéro, de 1 au nombre de profils, dans cet ordre : c'est lui que les longueurs donnent |
| `label` | son nom, tel qu'il a été écrit : `"dévers"` |
| `angle` | l'inclinaison du mur par rapport à la verticale, en degrés : négative pour une dalle, 0 pour un mur vertical, positive pour un dévers, 90 pour un toit |

### `lines` : les lignes

Les lignes, dans l'ordre de leurs numéros :

| Champ | Contenu |
|---|---|
| `id` | le numéro de la ligne, celui de son disque : `24` |
| `disc` | son disque, par son numéro (`id` dans `points`) : c'est là que le site écrit le numéro de la ligne |
| `pitches` | ses longueurs, par leur nom (`id` dans `pitches`) : d'abord celles de son chemin principal, du bas vers le haut, puis celles de ses branches et de ses détours qui n'y sont pas encore, dans l'ordre où ils ont été tracés |
| `comment` | facultatif : le commentaire écrit sur son disque à l'étape « Lignes » (voir plus bas) ; absent quand elle n'en a pas |

Une ligne a toujours au moins une longueur, et chacune de ses longueurs finit sur un relais.

**Le disque n'est qu'un repère** : il montre le numéro de la ligne, entouré des couleurs de ses
voies. Quickdrawn le pose sous la ligne, mais il peut être mis n'importe où, par exemple à côté
quand la place manque au pied du mur. Ce n'est donc pas le départ des voies : il n'est sur aucune
longueur, et n'a pas de profil. Le site dessine quand même le trait des voies qui partent du pied à
partir du disque de leur ligne : un fil du disque au premier point de leur longueur, puis le long de
la longueur. Les couleurs autour du disque sont celles de ces voies.

Les numéros des lignes ne se suivent pas forcément : une ligne supprimée laisse un trou, et un
numéro peut être donné à la main. Ce ne sont donc pas des places dans la liste, à la différence des
`id` des profils et des points.

### `pitches` : les longueurs

Une **longueur** est le trait que suit une voie entre deux arrêts : de son premier point, par les
dégaines qu'elle clippe et par ses jalons, jusqu'à un relais. En salle, une ligne n'a qu'une
longueur par chemin, de son pied à son relais. Une **grande voie** en a plusieurs : de son pied à un
premier relais, puis de relais en relais. Les longueurs sont données ligne par ligne, dans l'ordre
des lignes, puis dans celui de leur liste `pitches`.

| Champ | Contenu |
|---|---|
| `id` | son nom (voir plus bas) : `"24"`, `"24b"`, `"21.2"`. C'est lui que les voies donnent (`pitch` dans `routes.json`) |
| `points` | ses points, par leur numéro (`id` dans `points`), du bas vers le haut : son premier point, puis ses dégaines et ses jalons, puis son relais |
| `profiles` | le profil de chacun de ses tronçons, du bas vers le haut, par son numéro (`id` dans `profiles`), ou `null` pour un tronçon sans profil |

**Où part une longueur** : la première longueur d'un chemin part du pied de la ligne ; son premier
point est une dégaine, un jalon, ou le relais, pour une moulinette qui n'a que lui. Les suivantes
partent du relais où finit la précédente : leur premier point est ce relais. Le site le reconnaît
ainsi : une longueur dont le premier point est le relais où finit une autre longueur de sa ligne
la suit ; les autres partent du pied, et leurs voies partent du disque. Dans l'exemple, `5.2` part
du point 22, où finit `5.1`.

**Les chemins d'une ligne** se retrouvent en enchaînant ses longueurs : d'une longueur qui part du
pied, on passe à une longueur qui part de son relais, jusqu'à une longueur que rien ne suit. Le
chemin principal part de la première longueur de la liste de la ligne et prend, à chaque relais, la
première de la liste qui en part. Une branche de salle (qui quitte le chemin principal entre deux
dégaines, `1b` dans l'exemple) est une longueur de plus qui part du pied : ses premiers points sont
ceux du chemin principal.

Un tronçon va d'un point de la longueur au suivant, dégaine, jalon ou relais. `profiles` a donc un
élément de moins que `points`. Le fil qui va du disque au premier point n'est pas un tronçon : il
n'a pas de profil. Une moulinette sans jalon, dont la longueur n'a que son relais, n'a aucun
tronçon : sa liste `profiles` est vide, et ses voies n'ont pas de profil. Pour lui en donner un,
placer un jalon à son pied, à l'étape « Lignes » : le tronçon du jalon au relais prend un profil.

Les voies d'une longueur qui ne passe par aucune dégaine (son relais seul, ou son relais et des
jalons) se grimpent **en moulinette** : le site les dessine en tirets. Aucun champ ne le dit : le
site le voit aux genres des points de la longueur, longueur par longueur. Une ligne dont le chemin
principal est ainsi est une moulinette ; si une de ses branches passe par une dégaine, les voies de
cette branche sont en trait plein. Dans l'exemple, la ligne 4 n'a que son relais.

Les tronçons communs se reconnaissent sans calcul : deux longueurs qui ont les deux mêmes numéros
l'un après l'autre ont ce tronçon en commun, et le site dessine leurs voies côte à côte. Un tronçon
a le même profil dans toutes les longueurs qui le partagent. Une **section commune** à deux grandes
voies est une longueur de chacune, sous deux noms (`20.2` et `21.2`), avec les mêmes points et les
mêmes profils : leurs voies y sont côte à côte. Le fil qui part d'un disque est propre à sa ligne :
les voies de la ligne y sont côte à côte, et deux lignes dont les longueurs partent du même point
(deux moulinettes au même relais) ont chacune le leur, depuis leur propre disque.

Le site déduit le profil d'une voie des profils des tronçons de sa longueur (par exemple
« vertical - dévers » pour une longueur qui passe de l'un à l'autre).

### `points` : les disques, les dégaines, les jalons et les relais

Le disque de chaque ligne, et chaque dégaine, chaque jalon et chaque relais des lignes, une seule
fois, même quand plusieurs longueurs y passent. Les points que la détection a trouvés mais qu'aucune
ligne n'utilise ne sont pas exportés, ni leurs commentaires.

| Champ | Contenu |
|---|---|
| `id` | son numéro, de 1 au nombre de points, ligne par ligne : son disque, puis les points de ses chemins, du bas vers le haut, dans l'ordre où ils ont été tracés |
| `kind` | `"disc"` pour un disque, `"quickdraw"` pour une dégaine, `"waypoint"` pour un jalon, `"anchor"` pour un relais |
| `name` | pour un relais seulement : son nom (voir plus bas), `"24"`, `"24b"` ou `"21-1"`. Un numéro de point et un nom de relais n'ont rien à voir : dans l'exemple, le relais `"2"` est le point 12 |
| `at` | sa place |
| `comment` | facultatif, pour une dégaine, un jalon ou un relais : le commentaire écrit sur lui à l'étape « Lignes » (voir plus bas) ; absent quand il n'en a pas. Un disque n'en a jamais : le commentaire écrit sur lui est celui de sa ligne, dans `lines` |

Un **jalon** est un point par où passe le trait des voies, là où il n'y a pas de dégaine : une ligne
qui tourne entre deux dégaines, une moulinette qui ne monte pas droit. Le site ne le dessine pas,
mais fait passer le trait par lui.

Les numéros des points ne durent que le temps d'un export : un autre export du même mur, après une
correction des lignes, peut les changer. Le site ne doit pas les garder d'un export à l'autre.

## Les commentaires

Un commentaire est un texte libre, écrit à la main à l'étape « Lignes » (« Maillon usé, à
changer ») : jamais vide, sans espace au début ni à la fin. Il est toujours le dernier champ de sa
ligne ou de son point. Le site doit l'afficher comme du texte, jamais comme du
HTML : il peut contenir n'importe quel caractère, `<` et `&` compris.

## Les noms des longueurs

Les mêmes que dans `routes.json` (voir `format-voies.md`, « Les noms des longueurs ») :

- une ligne d'une seule longueur porte son numéro : `"24"` ;
- une branche, le nom de son relais : le numéro de la ligne et une lettre, `"24b"` ; un détour, le
  numéro de sa ligne et la première lettre libre ;
- les longueurs d'une grande voie, le nom de leur chemin, un point, puis leur rang du bas vers le
  haut : `"21.1"`, `"21.2"` ; celles d'une variante qui part d'un relais intermédiaire, le nom de la
  variante, `"6b.2"`, quand elles ne sont pas sur le chemin principal.

Les noms d'une ligne commencent par son numéro : deux lignes n'ont jamais une longueur du même nom.

## Les noms des relais

Quickdrawn nomme les relais comme à l'étape « Lignes ». Le nom est écrit une fois, sur le point du
relais (`name`) ; le relais d'une longueur est son dernier point. Tous les relais des lignes ont un
nom.

- le relais d'une ligne, en haut de son chemin principal, porte le numéro de la ligne : `24` ;
- un relais où montent deux lignes porte le plus petit de leurs numéros : dans l'exemple, les
  longueurs des lignes 2 et 3 finissent toutes les deux au point 12, le relais `"2"` ;
- le relais d'une branche porte le numéro de la ligne suivi d'une lettre, dans l'ordre où les
  branches ont été tracées : `24b`, puis `24c`… Les noms sont écrits en minuscules ;
- un **relais intermédiaire**, entre deux longueurs d'une grande voie, porte le numéro de la
  première ligne qui y passe, un tiret, et son rang sur le chemin, du bas : `21-1`, `21-2` (le rang
  suivant qui est libre, quand une variante passe par un autre relais que le chemin principal) ;
- un relais au pied d'un chemin, d'où part sa première longueur, prend le rang 0 : `21-0` ;
- un détour (une voie qui emprunte les dégaines d'une ligne voisine jusqu'à son relais) est un
  chemin de la ligne de la voie, qui finit au relais de la ligne voisine.

## Retrouver la longueur d'une voie

Dans `routes.json`, chaque voie donne sa longueur par son nom (`pitch`, voir `format-voies.md`) :
c'est l'`id` d'une longueur de `pitches`. Le nom se compare sans tenir compte des majuscules
(`"24B"` vaut `"24b"`). Une voie écrite en nombre (`"pitch": 24`) désigne la longueur `"24"`. Une
voie dont la longueur n'existe pas est une erreur que Quickdrawn signale, et qui empêche l'export :
le site n'en trouve donc jamais dans un export.

Une grande voie est dans `routes.json` une fois par longueur, de la même couleur : dans l'exemple
publié, la voie rouge de la ligne 5 est sur `5.1`, `5.2` et `5.3`, et la voie bleue de la ligne 4
sur `4.1` et `4.2`, qui a les mêmes points que `5.2`. La cotation d'ensemble d'une grande voie est
celle de sa ligne (`grade` dans `lines` de `routes.json`).
