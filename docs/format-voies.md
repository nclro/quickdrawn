# Le fichier des voies

Ce fichier décrit les voies d'un mur : leur ligne, leur cotation, leur couleur, leur nom, le
relais où elles finissent… C'est vous qui l'écrivez, à chaque renouvellement des voies, une fois
les lignes tracées dans QuickDrawn, puis vous le chargez dans QuickDrawn. Le fichier dit tout des
voies : QuickDrawn le vérifie et dessine chaque voie sur le plan. Pour changer une voie, on modifie
le fichier, puis on le charge de nouveau.

Format **version 1**, proposé le 04/12/2026 ; le relais d'une voie (`anchor`) y est ajouté le
06/12/2026.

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
    "26": {"instructions": ["Laissez la moulinette"]}
  },
  "routes": [
    {"line": 24, "anchor": "24b", "grade": "5a", "color": "orange", "name": "Premier envol", "setter": "Camille", "date": "2026-08", "instructions": ["Clipper à droite avant le volume"]},
    {"line": 24, "grade": "6b", "color": "#73339c", "name": "Coin tranquille", "setter": "Dominique", "date": "2026-08"},
    {"line": 26, "grade": "5c", "color": ["noir", "blanc"], "setter": "Morgan"},
    {"line": 26, "color": "rouge"}
  ]
}
```

## Écrire du JSON sans erreur

- Les textes sont entre guillemets droits : `"rouge"`, jamais `« rouge »` ni `'rouge'`.
- Une virgule sépare deux éléments, **mais pas après le dernier** d'une liste `[…]` ou d'un groupe
  `{…}`.
- Les nombres s'écrivent sans guillemets : `"line": 24`.
- Le fichier est enregistré en UTF-8 (le choix habituel des éditeurs de texte).
- Pas de tabulation à l'intérieur d'un texte (elle arrive souvent par un copier-coller) : une espace
  à la place.
- Un éditeur qui connaît le JSON (VS Code, par exemple) signale les erreurs pendant qu'on écrit.
  QuickDrawn les signale aussi au chargement, avec le numéro de la ligne fautive.
- Seuls les champs décrits ci-dessous sont acceptés : un champ mal orthographié (`"ancor"` pour
  `"anchor"`) est refusé au chargement, avec la liste des champs possibles à cet endroit, plutôt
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
| `routes` | oui | la liste des voies |

### `colors` : la palette

Chaque couleur a un nom, non vide, et un code hexadécimal (`"#d22027"`, ou en court `"#d22"`).
L'ordre de la palette est celui de l'affichage. Les noms s'affichent tels qu'ils sont écrits ici :
ce sont eux qu'une voie utilise.

### `lines` : ce qui vaut pour toute une ligne

Le numéro de la ligne, **entre guillemets**, puis :

| Champ | Contenu |
|---|---|
| `instructions` | les consignes de toute la ligne, en liste : `["Laissez la moulinette"]` |

### `routes` : les voies

Une voie par élément de la liste :

| Champ | Obligatoire | Contenu |
|---|---|---|
| `line` | oui | le numéro de la ligne, celui du disque : `24` |
| `anchor` | non | le relais où finit la voie, quand ce n'est pas celui de sa ligne : `"24b"` (voir plus bas). Sans lui, la voie finit au relais de sa ligne ; écrire celui de sa ligne (`"24"` pour la ligne 24) est permis, mais inutile |
| `color` | oui | un nom de la palette (`"orange"`), un code hexadécimal (`"#73339c"`), ou deux couleurs pour une voie bicolore (`["noir", "blanc"]`) |
| `grade` | non | la cotation : `"6a+"`. Sans cotation, la voie est « pas encore cotée » |
| `name` | non | le nom de la voie |
| `setter` | non | l'ouvreur |
| `date` | non | la date d'ouverture, année puis mois : `"2026-08"` |
| `instructions` | non | les consignes de la voie, en liste, même s'il n'y en a qu'une : `["Sans colo"]` |

Règles :

- **Une seule voie d'une couleur donnée sur une ligne** : c'est la ligne et la couleur qui
  reconnaissent une voie.
- **Pas de profil** : il se règle dans QuickDrawn, sur la ligne, tronçon par tronçon ; une voie prend
  celui des tronçons où elle passe.
- **L'ordre des voies d'une ligne compte** : la première écrite est dessinée à gauche, et sa couleur
  vient en premier autour du disque, en partant du haut. Pour une ligne avec une branche, écrire
  d'abord les voies du côté gauche : quand la branche part à droite, celles qui continuent tout
  droit, puis celles qui y finissent ; sinon, leurs traits se croisent là où elle part.
- Pour reconnaître une couleur, les majuscules et les accents ne comptent pas : `"Gris foncé"` et
  `"gris fonce"` désignent la même couleur.
- Une couleur donnée par son seul code hexadécimal, absente de la palette, n'a pas de nom :
  QuickDrawn le signale, pour que vous l'ajoutiez à la palette avec son nom.
- **Un texte entre crochets** (`"[Nom de la voie]"`) est un exemple du modèle de fichier (voir plus
  bas), resté à sa place : QuickDrawn le signale comme une erreur, qui empêche l'export. Cela vaut
  pour la cotation, le nom, l'ouvreur et les consignes, de la voie comme de la ligne.

### Les noms des relais

QuickDrawn nomme les relais lui-même, d'après les lignes tracées, et montre leurs noms à l'étape
« Lignes » :

- le relais d'une ligne porte le numéro de la ligne, celui de son disque : `24` ;
- un relais où montent deux lignes porte le plus petit de leurs numéros, mais le numéro de l'une
  comme de l'autre le désigne : pour un relais commun aux lignes 24 et 25, `"24"` et `"25"` sont le
  même relais ;
- le relais d'une **branche** (un chemin de la ligne qui finit sur un autre relais, par exemple une
  ligne qui a un seul départ et deux relais) porte le numéro de la ligne suivi d'une lettre, dans
  l'ordre où les branches ont été tracées : `24b`, puis `24c`… C'est ce nom qui est écrit à côté
  du relais, sur le plan ;
- une voie qui emprunte les dégaines d'une ligne voisine jusqu'à son relais (un détour tracé à
  l'étape « Lignes ») donne le numéro de cette ligne : `"anchor": "25"` ;
- une correction des lignes peut changer des noms : supprimer une branche décale les lettres des
  branches tracées après elle, et un détour d'une ligne de plus petit numéro qui monte au relais
  d'une branche lui donne son propre numéro (le relais `24b` devient `23b`, et `24c` devient
  `24b`). QuickDrawn retient les noms au moment où vous chargez le fichier des voies : si un nom
  écrit dans le fichier ne désigne plus le même relais, il le signale comme une erreur, avec le
  nouveau nom de l'ancien relais. Corrigez alors le fichier, puis chargez-le de nouveau.

Comme pour les couleurs, les majuscules ne comptent pas : `"24B"` vaut `"24b"`. Quand aucun chemin
de la ligne de la voie ne va au relais nommé, ou quand plusieurs y vont, QuickDrawn le signale dans
ses alertes et dessine la voie jusqu'au relais de sa ligne.

## Partir d'un modèle

À l'étape « Voies », le bouton « Modèle de fichier » télécharge un fichier des voies à remplir,
d'après les lignes tracées. Il porte le nom de l'image (`grand-mur.routes.json`) :

- **une voie par chemin**, dans l'ordre des lignes : une pour chaque ligne, et une pour chaque
  branche ou détour, avec le nom de son relais déjà écrit (`"anchor": "24b"`). Sa couleur reste à
  choisir (`"color": ""`). Seules les lignes qui ont leur disque, donc leur relais, ont des voies :
  une ligne qui ne monte pas encore à un relais est à corriger d'abord, à l'étape « Lignes » ;
- **les voies d'une ligne vont de gauche à droite**, d'après l'endroit où leurs chemins se séparent,
  comme le demande la règle de l'ordre (plus haut) ;
- **la première voie montre tous les champs**, et **sa ligne une consigne** de toute la ligne (dans
  `lines`), avec des exemples : la date du mois en cours, et des textes entre crochets (`"grade":
  "[5c]"`, `"name": "[Nom de la voie]"`), à remplacer ou à supprimer. Son `anchor` peut être retiré
  quand c'est le relais de sa ligne ;
- **le nom du mur, la palette et les consignes des lignes** viennent de la liste déjà chargée, celle
  du renouvellement précédent (les consignes des lignes qui n'existent plus sont laissées de côté).
  Une consigne suit le numéro de sa ligne : si les lignes ont été renumérotées depuis, vérifiez
  qu'elle est toujours sur la bonne. Pour un mur nouveau, le nom du mur est celui de l'image, et la
  palette est un exemple de couleurs courantes, à corriger et à compléter.

Pour ajouter une voie sur la même ligne, copier sa ligne de texte. Chaque voie finit par une
virgule, sauf la dernière de la liste : en copiant la dernière, ajouter une virgule entre elle et sa
copie.

Le modèle se charge tel quel : chaque couleur encore à choisir (« couleur à choisir ») et chaque
exemple entre crochets resté à sa place est une erreur dans les alertes, avec la ligne du fichier où
il se trouve. C'est la liste de ce qui reste à remplir. Seule la date d'exemple, une date possible,
n'est pas signalée : à vérifier.

## Depuis un CSV des voies

Un CSV des voies (une voie par ligne de texte, colonnes séparées par « ; », avec les colonnes du
tableau ci-dessous) se convertit avec l'outil `tools/csv_to_routes.py` :

```sh
python3 tools/csv_to_routes.py voies.csv couleurs.json -o voies.json --wall "Grand mur"
```

- `voies.csv` : le CSV des voies ; `couleurs.json` : la palette, sous la forme
  `{"rouge": {"nom": "rouge", "hex": "#d22027"}, …}`.
- L'outil n'écrit rien s'il trouve une erreur (couleur inconnue, deux voies de la même couleur sur
  une ligne, deux consignes différentes pour une ligne). Il relit ce qu'il a écrit et le compare au
  CSV.
- Il signale ce qui n'est pas repris : les profils, qui se règlent dans QuickDrawn.

| Colonne du CSV | Dans le fichier des voies |
|---|---|
| Ligne | `line` |
| Cotation (vide ou « ? » : pas encore cotée) | `grade` (absent si pas encore cotée) |
| Couleur | `color` |
| Nom | `name` |
| Ouvreur | `setter` |
| Date (`08/2026`) | `date` (`"2026-08"`) |
| Consignes (séparées par « / ») | `instructions` (liste) |
| Consigne de la ligne | `instructions` de la ligne, dans `lines` |
| Profil (`vertical - dévers+`) | rien : le profil se règle dans QuickDrawn, sur la ligne, tronçon par tronçon |
| Relais | `anchor`, quand ce n'est pas le numéro de la ligne : `"24b"` |
