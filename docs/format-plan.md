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
champ facultatif, que le site peut ignorer.

Un exemple complet est dans le dépôt : `output/plan.json`, `output/plan.webp` et
`output/routes.json`, le contenu de l'archive exportée du projet `input/plan.quickdrawn` (un mur
inventé, avec une branche, un relais commun à deux lignes, une moulinette, des jalons et des
commentaires), avec sa liste des voies `input/plan.routes.json`.

## Ce qu'il contient, et ce qu'il ne contient pas

Le plan contient ce qui change rarement : les lignes, leurs chemins et les profils de leurs
tronçons, et les commentaires écrits sur les lignes et sur leurs points. Les profils sont
facultatifs : un mur sans profil s'exporte, avec une liste `profiles` vide et `null` pour chaque
tronçon. **Les voies n'y sont pas** : elles changent à chaque renouvellement, et elles sont dans
`routes.json`, que QuickDrawn ne transforme pas ; le site les dessine lui-même le long des lignes.
Il n'y a pas non plus de tailles : le site les déduit de l'écart entre les disques, qu'il mesure,
et, comme QuickDrawn, ne dessine jamais un disque plus grand qu'une taille fixe à l'écran (voir
`projet.md`, « Les voies »).

L'export est refusé pour une erreur des lignes : aucune ligne tracée, une ligne sans relais, une
ligne qui finit sur un relais proposé par le tracé et pas encore validé, deux lignes du même
numéro, une ligne dont le disque ou un point sort de l'image exportée (un cadre trop serré, par
exemple). Un message le dit, et la correction se fait à l'étape « Lignes », ou, pour ce qui sort de
l'image, en élargissant le cadre. Il l'est aussi quand le cadre ou la détection ont changé depuis
le dernier passage à l'étape « Lignes » : c'est elle qui met les lignes à jour, dès qu'on l'ouvre.
Il l'est quand la liste des voies chargée a une erreur (une voie sur une ligne qui n'existe pas,
une couleur inconnue…) : elle est dans les alertes de l'étape « Voies ». Ses avertissements (une
couleur sans nom, une ligne sans voie, des voies qui se chevauchent) ne l'empêchent pas. Il l'est
enfin quand l'image recadrée dépasse 16 383 pixels de côté, la plus grande que le format WebP
puisse écrire.

## Un exemple

Un petit mur de quatre lignes : la ligne 1 a une branche (son relais `1b`), les lignes 2 et 3 montent
au même relais, et la ligne 4 est une moulinette. La ligne 4 et une dégaine de la ligne 2 ont un
commentaire.

```json
{
  "format": "quickdrawn-plan",
  "version": 1,
  "image": {"file":"plan.webp","width":360,"height":700},
  "profiles": [
    {"id":1,"label":"dalle","angle":-5},
    {"id":2,"label":"vertical","angle":0},
    {"id":3,"label":"dévers","angle":20}
  ],
  "lines": [
    {"id":1,"disc":1,"paths":[{"points":[2,3,4,5],"profiles":[2,3,3]},{"points":[2,3,6,7],"profiles":[2,3,null]}]},
    {"id":2,"disc":8,"paths":[{"points":[9,10,11,12],"profiles":[1,2,2]}]},
    {"id":3,"disc":13,"paths":[{"points":[14,15,16,12],"profiles":[2,2,2]}]},
    {"id":4,"disc":17,"paths":[{"points":[18],"profiles":[]}],"comment":"Corde en place pour les cours"}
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
    {"id":18,"kind":"anchor","name":"4","at":[300,92]}
  ]
}
```

Chaque profil, chaque ligne et chaque point est écrit sur une ligne de texte : le fichier se lit
facilement, et deux exports d'un même mur se comparent ligne à ligne.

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
| `points` | les disques, les dégaines, les jalons et les relais des lignes |

### `image` : l'image du mur

L'image ouverte dans QuickDrawn, recadrée et redressée comme à l'étape « Recadrage », à sa pleine
résolution, en WebP de qualité 85 % : elle reste nette quand on l'agrandit sur un téléphone. Toutes
les places du fichier s'y rapportent.

### `profiles` : les profils

Les profils créés à l'étape « Profils », du moins raide au plus raide ; la liste est vide pour un
mur sans profil :

| Champ | Contenu |
|---|---|
| `id` | son numéro, de 1 au nombre de profils, dans cet ordre : c'est lui que les chemins donnent |
| `label` | son nom, tel qu'il a été écrit : `"dévers"` |
| `angle` | l'inclinaison du mur par rapport à la verticale, en degrés : négative pour une dalle, 0 pour un mur vertical, positive pour un dévers, 90 pour un toit |

### `lines` : les lignes

Les lignes, dans l'ordre de leurs numéros :

| Champ | Contenu |
|---|---|
| `id` | le numéro de la ligne, celui de son disque : `24`. C'est lui que les voies donnent (`line` dans `routes.json`) |
| `disc` | son disque, par son numéro (`id` dans `points`) : c'est là que le site écrit le numéro de la ligne |
| `paths` | ses chemins : d'abord le chemin principal, puis ses branches et ses détours, dans l'ordre où ils ont été tracés |
| `comment` | facultatif : le commentaire écrit sur son disque à l'étape « Lignes » (voir plus bas) ; absent quand elle n'en a pas |

Une ligne a toujours au moins un chemin, et chacun de ses chemins finit sur un relais.

**Le disque n'est qu'un repère** : il montre le numéro de la ligne, entouré des couleurs de ses
voies. QuickDrawn le pose sous la ligne, mais il peut être mis n'importe où, par exemple à côté
quand la place manque au pied du mur. Ce n'est donc pas le départ des voies : il n'est sur aucun
chemin, et n'a pas de profil. Le site dessine quand même le trait de chaque voie à partir du disque
de sa ligne : un fil du disque au premier point du chemin de la voie, puis le long du chemin.

Les numéros des lignes ne se suivent pas forcément : une ligne supprimée laisse un trou, et un
numéro peut être donné à la main. Ce ne sont donc pas des places dans la liste, à la différence des
`id` des profils et des points.

### `paths` : les chemins d'une ligne

Un chemin est le trait que suit une voie : de son premier point, par les dégaines qu'elle clippe et
par ses jalons, jusqu'à son relais.

| Champ | Contenu |
|---|---|
| `points` | ses points, par leur numéro (`id` dans `points`) : ses dégaines et ses jalons du bas vers le haut, puis son relais. Le premier est donc une dégaine, un jalon, ou le relais, pour une moulinette qui n'a que lui |
| `profiles` | le profil de chacun de ses tronçons, du bas vers le haut, par son numéro (`id` dans `profiles`), ou `null` pour un tronçon sans profil |

Un tronçon va d'un point du chemin au suivant, dégaine, jalon ou relais. `profiles` a donc un
élément de moins que `points`. Le fil qui va du disque au premier point n'est pas un tronçon : il
n'a pas de profil. Une moulinette sans jalon, dont le chemin n'a que son relais, n'a aucun tronçon :
sa liste `profiles` est vide, et ses voies n'ont pas de profil. Pour lui en donner un, placer un
jalon à son pied, à l'étape « Lignes » : le tronçon du jalon au relais prend un profil.

Les voies d'un chemin qui ne passe par aucune dégaine (son relais seul, ou son relais et des
jalons) se grimpent **en moulinette** : le site les dessine en tirets. Aucun champ ne le dit : le
site le voit aux genres des points du chemin, chemin par chemin. Une ligne dont le chemin principal
est ainsi est une moulinette ; si une de ses branches passe par une dégaine, les voies de cette
branche sont en trait plein. Dans l'exemple, la ligne 4 n'a que son relais.

Les tronçons communs se reconnaissent sans calcul : deux chemins qui ont les deux mêmes numéros
l'un après l'autre ont ce tronçon en commun, et le site dessine leurs voies côte à côte. Un tronçon
a le même profil dans tous les chemins qui le partagent. Le fil qui part d'un disque est propre à sa
ligne : les voies de la ligne y sont côte à côte, et deux lignes dont les chemins partent du même
point (deux moulinettes au même relais) ont chacune le leur, depuis leur propre disque.

Le site déduit le profil d'une voie des profils des tronçons de son chemin (par exemple
« vertical - dévers » pour un chemin qui passe de l'un à l'autre).

### `points` : les disques, les dégaines, les jalons et les relais

Le disque de chaque ligne, et chaque dégaine, chaque jalon et chaque relais des lignes, une seule
fois, même quand plusieurs chemins y passent. Les points que la détection a trouvés mais qu'aucune
ligne n'utilise ne sont pas exportés, ni leurs commentaires.

| Champ | Contenu |
|---|---|
| `id` | son numéro, de 1 au nombre de points, ligne par ligne : son disque, puis les points de ses chemins dans l'ordre où ils passent par eux |
| `kind` | `"disc"` pour un disque, `"quickdraw"` pour une dégaine, `"waypoint"` pour un jalon, `"anchor"` pour un relais |
| `name` | pour un relais seulement : son nom (voir plus bas), `"24"` ou `"24b"`. Un numéro de point et un nom de relais n'ont rien à voir : dans l'exemple, le relais `"2"` est le point 12 |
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

## Les noms des relais

QuickDrawn nomme les relais comme à l'étape « Lignes » (voir aussi `format-voies.md`). Le nom est
écrit une fois, sur le point du relais (`name`) ; le relais d'un chemin est son dernier point.

- le relais d'une ligne porte le numéro de la ligne : `24` ;
- un relais où montent deux lignes porte le plus petit de leurs numéros : dans l'exemple, les
  chemins des lignes 2 et 3 finissent tous les deux au point 12, le relais `"2"` ;
- le relais d'une branche porte le numéro de la ligne suivi d'une lettre, dans l'ordre où les
  branches ont été tracées : `24b`, puis `24c`… Les noms sont écrits en minuscules ;
- un détour (une voie qui emprunte les dégaines d'une ligne voisine jusqu'à son relais) est un
  chemin de la ligne de la voie, qui finit au relais de la ligne voisine.

## Retrouver le chemin d'une voie

Dans `routes.json`, chaque voie donne sa ligne, par son numéro (`id` dans `lines`), et, quand ce
n'est pas celui de sa ligne, le relais où elle finit (`line` et `anchor`, voir `format-voies.md`).
QuickDrawn retrouve son chemin ainsi, et le site peut faire de même :

1. une voie **sans relais** suit le premier chemin de sa ligne, le chemin principal ;
2. une voie **avec un relais** : on cherche le point de ce relais. Le nom se compare sans tenir
   compte des majuscules (`"24B"` vaut `"24b"`) : c'est le point `anchor` qui porte ce nom. Le
   numéro d'une ligne désigne aussi le relais de son chemin principal (son dernier point), même
   quand ce relais porte le numéro d'une autre ligne : dans l'exemple, `"3"` désigne le point 12,
   le relais `"2"`, où monte la ligne 3 ;
3. parmi les chemins de la ligne de la voie, on prend le chemin principal s'il finit sur ce point,
   sinon celui qui y finit. Quand aucun chemin n'y va, QuickDrawn le signale dans ses alertes et
   dessine la voie sur le chemin principal ; quand plusieurs y vont, il le signale aussi et prend
   le premier d'entre eux.

Dans l'exemple, une voie de la ligne 1 qui finit au relais `"1b"` (le point 7) suit le second
chemin de la ligne 1 ; une voie de la ligne 2 qui finit au relais `"3"` (le point 12) suit le
chemin principal de la ligne 2, qui y finit.
