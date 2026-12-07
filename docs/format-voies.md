# Le fichier des voies

Ce fichier décrit les voies d'un mur, longueur par longueur : leur cotation, leur couleur, leur
nom… C'est vous qui l'écrivez, à chaque renouvellement des voies, une fois les lignes tracées dans
QuickDrawn, puis vous le chargez dans QuickDrawn. Le fichier dit tout des voies : QuickDrawn le
vérifie et dessine chaque voie sur le plan. Pour changer une voie, on modifie le fichier, puis on le
charge de nouveau.

En salle, une voie n'a qu'une **longueur**, de son pied à son relais. Une **grande voie** en a
plusieurs : de son pied à un premier relais, puis de relais en relais jusqu'en haut. Le fichier
donne les voies de chaque longueur, que QuickDrawn nomme d'après les lignes tracées (voir « Les noms
des longueurs ») ; le plan exporté décrit les mêmes longueurs, sous les mêmes noms
(`format-plan.md`) : le site rapproche les deux fichiers par ces noms.

Format **version 1**, proposé le 04/12/2026 ; les voies y sont données longueur par longueur
(`pitches` et `pitch`), avec la cotation d'ensemble d'une grande voie, depuis le 07/12/2026.

## Un exemple

```json
{
  "format": "quickdrawn-routes",
  "version": 1,
  "wall": "Grand mur",
  "colors": {
    "rouge": "#d22027",
    "orange": "#f79132",
    "noir": "#231f20",
    "blanc": "#ffffff"
  },
  "lines": {
    "26": {"instructions": ["Laissez la moulinette"]},
    "30": {"grade": "6a"}
  },
  "pitches": [
    {"pitch": 24, "grade": "5a", "color": "orange", "name": "Premier envol", "setter": "Camille", "date": "2026-08", "instructions": ["Clipper à droite avant le volume"]},
    {"pitch": "24b", "grade": "6b", "color": "#73339c", "name": "Coin tranquille", "setter": "Dominique", "date": "2026-08"},
    {"pitch": "30.1", "grade": "5c", "color": "noir", "name": "Les Dalles"},
    {"pitch": "30.2", "grade": "6a", "color": "noir", "name": "Les Dalles"},
    {"pitch": 26, "grade": "5c", "color": ["noir", "blanc"], "setter": "Morgan"},
    {"pitch": 26, "color": "rouge"}
  ]
}
```

La ligne 24 a deux voies d'une longueur : l'une jusqu'au relais de la ligne, l'autre jusqu'au
relais de sa branche, `24b`. La ligne 30 est une grande voie de deux longueurs, `30.1` puis `30.2`,
cotée 6a dans son ensemble. La ligne 26, une moulinette, a deux voies.

## Écrire du JSON sans erreur

- Les textes sont entre guillemets droits : `"rouge"`, jamais `« rouge »` ni `'rouge'`.
- Une virgule sépare deux éléments, **mais pas après le dernier** d'une liste `[…]` ou d'un groupe
  `{…}`.
- Les nombres s'écrivent sans guillemets : `"version": 1`. Le nom d'une longueur est un texte
  (`"pitch": "24b"`) ; quand c'est un simple numéro, il peut aussi s'écrire en nombre :
  `"pitch": 24` vaut `"pitch": "24"`.
- Le fichier est enregistré en UTF-8 (le choix habituel des éditeurs de texte).
- Pas de tabulation à l'intérieur d'un texte (elle arrive souvent par un copier-coller) : une espace
  à la place.
- Un éditeur qui connaît le JSON (VS Code, par exemple) signale les erreurs pendant qu'on écrit.
  QuickDrawn les signale aussi au chargement, avec le numéro de la ligne fautive.
- Seuls les champs décrits ci-dessous sont acceptés : un champ mal orthographié (`"colour"` pour
  `"color"`) est refusé au chargement, avec la liste des champs possibles à cet endroit, plutôt
  que d'être oublié sans rien dire.

## Le contenu

### En tête du fichier

| Champ | Obligatoire | Contenu |
|---|---|---|
| `format` | oui | toujours `"quickdrawn-routes"` |
| `version` | oui | toujours `1` |
| `wall` | non | le nom du mur, pour s'y retrouver |
| `colors` | oui | la palette : les couleurs de prises de la salle |
| `lines` | non | ce qui vaut pour toute une ligne |
| `pitches` | oui | les voies de chaque longueur |

### `colors` : la palette

Chaque couleur a un nom, non vide, et un code hexadécimal (`"#d22027"`, ou en court `"#d22"`).
L'ordre de la palette est celui de l'affichage. Les noms s'affichent tels qu'ils sont écrits ici :
ce sont eux qu'une voie utilise.

### `lines` : ce qui vaut pour toute une ligne

Le numéro de la ligne, **entre guillemets**, puis :

| Champ | Contenu |
|---|---|
| `grade` | la cotation d'ensemble d'une grande voie : `"6a"`. Chaque longueur a la sienne, dans `pitches` |
| `instructions` | les consignes de toute la ligne, en liste : `["Laissez la moulinette"]` |

### `pitches` : les voies de chaque longueur

Une voie d'une longueur par élément de la liste. Une grande voie y est donc plusieurs fois : une
fois sur chacune de ses longueurs, de la même couleur.

| Champ | Obligatoire | Contenu |
|---|---|---|
| `pitch` | oui | le nom de la longueur (voir plus bas) : `24` pour la ligne 24, d'une seule longueur, `"24b"` pour sa branche, `"30.2"` pour la deuxième longueur de la grande voie 30 |
| `color` | oui | un nom de la palette (`"orange"`), un code hexadécimal (`"#73339c"`), ou deux couleurs pour une voie bicolore (`["noir", "blanc"]`) |
| `grade` | non | la cotation de la longueur : `"6a+"`. Sans cotation, la voie est « pas encore cotée » |
| `name` | non | le nom de la voie |
| `setter` | non | l'ouvreur |
| `date` | non | la date d'ouverture, année puis mois : `"2026-08"` |
| `instructions` | non | les consignes de la voie, en liste, même s'il n'y en a qu'une : `["Sans colo"]` |

Règles :

- **Une seule voie d'une couleur donnée sur une longueur** : c'est la longueur et la couleur qui
  reconnaissent une voie.
- **Une grande voie a une entrée par longueur**, de la même couleur, avec la cotation de chacune ;
  sa cotation d'ensemble est celle de sa ligne, dans `lines`. Une voie peut s'arrêter à un relais
  intermédiaire : elle n'est alors que sur les longueurs qui y montent.
- **Une section commune à deux lignes**, une longueur qui sert à deux grandes voies, est une
  longueur de chacune, avec son propre nom (`"20.2"` et `"21.2"`) : chaque voie y est décrite sur la
  longueur de sa ligne.
- **Pas de profil** : il se règle dans QuickDrawn, sur la ligne, tronçon par tronçon ; une voie prend
  celui des tronçons où elle passe.
- **L'ordre des voies d'une longueur compte** : la première écrite est dessinée à gauche, et la
  couleur des voies qui partent du pied vient dans cet ordre autour du disque, en partant du haut.
  Pour une ligne avec une branche, écrire d'abord les voies du côté gauche : quand la branche part
  à droite, celles qui continuent tout droit, puis celles qui y finissent ; sinon, leurs traits se
  croisent là où elle part. Sur les longueurs d'une grande voie, garder le même ordre d'une
  longueur à l'autre.
- Pour reconnaître une couleur, les majuscules et les accents ne comptent pas : `"Gris foncé"` et
  `"gris fonce"` désignent la même couleur.
- Une couleur donnée par son seul code hexadécimal, absente de la palette, n'a pas de nom :
  QuickDrawn le signale, pour que vous l'ajoutiez à la palette avec son nom.
- **Un texte entre crochets** (`"[Nom de la voie]"`) est un exemple du modèle de fichier (voir plus
  bas), resté à sa place : QuickDrawn le signale comme une erreur, qui empêche l'export. Cela vaut
  pour la cotation, le nom, l'ouvreur et les consignes, de la voie comme de la ligne.
- **Une longueur sans voie** (peut-être en cours d'ouverture) est un avertissement, qui n'empêche
  pas l'export.

### Les noms des longueurs

QuickDrawn nomme les longueurs lui-même, d'après les lignes tracées, et écrit leurs noms à l'étape
« Voies », à côté de leurs traits, quand le plan ne les montre pas déjà (le numéro du disque, ou le
nom du relais où finit la longueur) :

- une ligne d'une seule longueur porte son numéro, celui de son disque : `24` ;
- une **branche** (un chemin de la ligne qui finit sur un autre relais, par exemple une ligne qui a
  un seul départ et deux relais) porte le nom de son relais : le numéro de la ligne suivi d'une
  lettre, dans l'ordre où les branches ont été tracées, `24b`, puis `24c`… ;
- un **détour** (une voie qui emprunte les dégaines d'une ligne voisine jusqu'à son relais, tracé à
  l'étape « Lignes ») porte le numéro de sa ligne suivi de la première lettre que n'a aucun autre
  chemin de la ligne : `23b` pour un détour de la ligne 23 jusqu'au relais de la ligne 24 ;
- les longueurs d'une **grande voie** portent le nom de leur chemin, un point, puis leur rang, du bas
  vers le haut : `30.1`, `30.2`. Une branche qui part d'un relais intermédiaire est une variante :
  ses longueurs sont nommées d'après elle (`6b.2`, pour une variante de la deuxième longueur de la
  ligne 6), et celles qu'elle partage avec le chemin principal gardent leur nom (`6.1`) ;
- une **section commune** à deux grandes voies est une longueur de chacune, chacune sous le nom
  que lui donne sa ligne : `20.2` et `21.2`, avec les mêmes points.

Une correction des lignes peut changer des noms : une ligne qui passe désormais par un relais
intermédiaire a deux longueurs (`24` devient `24.1` et `24.2`), et supprimer une branche décale les
lettres des branches tracées après elle. QuickDrawn retient les noms au moment où vous chargez le
fichier des voies : si un nom écrit dans le fichier ne désigne plus la même longueur, il le signale
comme une erreur, avec le nouveau nom de l'ancienne longueur. Corrigez alors le fichier, puis
chargez-le de nouveau. Une longueur reste la même tant qu'elle va du même départ (le pied de sa
ligne, ou un relais) au même relais, sur la même ligne : une dégaine ou un jalon ajouté ou retiré en
chemin ne change rien, un relais déplacé en fait une autre longueur. Les majuscules ne comptent pas :
`"24B"` vaut `"24b"`.

### Les noms des relais

Les relais sont nommés à l'étape « Lignes » : le relais d'une ligne porte son numéro (`24`), celui
d'une branche le nom de la branche (`24b`), et un **relais intermédiaire**, entre deux longueurs, le
numéro de la ligne, un tiret et son rang, du bas : `30-1` (un relais au pied de la ligne, d'où part
sa première longueur, a le rang 0 : `30-0`). Le fichier des voies ne les donne pas, mais une
consigne peut les citer : « Traverser à gauche jusqu'au relais 4-1 ».

## Partir d'un modèle

À l'étape « Voies », le bouton « Modèle de fichier » télécharge un fichier des voies à remplir,
d'après les lignes tracées. Il porte le nom de l'image (`grand-mur.routes.json`) :

- **une voie par longueur**, dans l'ordre des lignes, avec le nom de sa longueur déjà écrit
  (`"pitch": "24b"`). Sa couleur reste à choisir (`"color": ""`). Seules les lignes qui ont leur
  disque, donc leur relais, ont des voies : une ligne qui ne monte pas encore à un relais est à
  corriger d'abord, à l'étape « Lignes » ;
- **les longueurs d'une ligne vont du bas vers le haut, chemin par chemin, de gauche à droite**,
  d'après l'endroit où leurs chemins se séparent, comme le demande la règle de l'ordre (plus haut) ;
  une longueur commune à deux chemins d'une ligne n'y est qu'une fois ;
- **la première voie montre tous les champs**, et **sa ligne une consigne** de toute la ligne (dans
  `lines`), avec des exemples : la date du mois en cours, et des textes entre crochets (`"grade":
  "[5c]"`, `"name": "[Nom de la voie]"`), à remplacer ou à supprimer ;
- **le nom du mur, la palette, et les cotations et les consignes des lignes** viennent de la liste
  déjà chargée, celle du renouvellement précédent (celles des lignes qui n'existent plus sont
  laissées de côté). Une consigne suit le numéro de sa ligne : si les lignes ont été renumérotées
  depuis, vérifiez qu'elle est toujours sur la bonne. Pour un mur nouveau, le nom du mur est celui de l'image, et la
  palette est un exemple de couleurs courantes, à corriger et à compléter.

Pour ajouter une voie sur la même longueur, copier sa ligne de texte. Pour une grande voie, donner
la même couleur à chacune de ses longueurs, et sa cotation d'ensemble à sa ligne
(`"30": {"grade": "6a"}` dans `lines`). Chaque voie finit par une
virgule, sauf la dernière de la liste : en copiant la dernière, ajouter une virgule entre elle et sa
copie.

Le modèle se charge tel quel : chaque couleur encore à choisir (« couleur à choisir ») et chaque
exemple entre crochets resté à sa place est une erreur dans les alertes, avec la ligne du fichier où
il se trouve. C'est la liste de ce qui reste à remplir. Seule la date d'exemple, une date possible,
n'est pas signalée : à vérifier.

## Depuis un CSV des voies

Un CSV des voies d'une salle (une voie d'une longueur par ligne de texte, colonnes séparées par
« ; », avec les colonnes du tableau ci-dessous) se convertit avec l'outil `tools/csv_to_routes.py` :

```sh
python3 tools/csv_to_routes.py voies.csv couleurs.json -o voies.json --wall "Grand mur"
```

- `voies.csv` : le CSV des voies ; `couleurs.json` : la palette, sous la forme
  `{"rouge": {"nom": "rouge", "hex": "#d22027"}, …}`.
- L'outil n'écrit rien s'il trouve une erreur (couleur inconnue, deux voies de la même couleur sur
  une longueur, deux consignes différentes pour une ligne, un relais qui n'est pas une longueur de
  la ligne). Il relit ce qu'il a écrit et le compare au CSV.
- Le CSV ne décrit pas les grandes voies : une ligne de plusieurs longueurs se complète à la main.
- Il signale ce qui n'est pas repris : les profils, qui se règlent dans QuickDrawn.

| Colonne du CSV | Dans le fichier des voies |
|---|---|
| Ligne | `pitch`, quand la colonne Relais est vide ou donne le numéro de la ligne : `"24"` |
| Cotation (vide ou « ? » : pas encore cotée) | `grade` (absent si pas encore cotée) |
| Couleur | `color` |
| Nom | `name` |
| Ouvreur | `setter` |
| Date (`08/2026`) | `date` (`"2026-08"`) |
| Consignes (séparées par « / ») | `instructions` (liste) |
| Consigne de la ligne | `instructions` de la ligne, dans `lines` |
| Profil (`vertical - dévers+`) | rien : le profil se règle dans QuickDrawn, sur la ligne, tronçon par tronçon |
| Relais | `pitch`, quand ce n'est pas le numéro de la ligne : le nom de la branche (`"24b"`) ou du détour (`"23b"`). Pour un détour, c'est le nom que l'étape « Voies » écrit à côté de lui, pas celui du relais où il finit (`"24"`), qui est refusé |
