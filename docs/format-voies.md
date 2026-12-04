# Le fichier des voies

Ce fichier décrit les voies d'un mur : leur ligne, leur cotation, leur couleur, leur nom… C'est
vous qui l'écrivez, à chaque renouvellement des voies, puis vous le chargez dans QuickDrawn.
QuickDrawn rattache chaque voie à sa ligne et lui trace son chemin sur le plan.

Format **version 1**, proposé le 04/12/2026.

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
    {"line": 24, "grade": "5a", "color": "orange", "name": "Premier envol", "setter": "Camille", "date": "2026-08", "instructions": ["Clipper à droite avant le volume"]},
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
- Un éditeur qui connaît le JSON (VS Code, par exemple) signale les erreurs pendant qu'on écrit.
  QuickDrawn les signale aussi au chargement, avec le numéro de la ligne fautive.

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

Chaque couleur a un nom et un code hexadécimal (`"#d22027"`, ou en court `"#d22"`). L'ordre de la
palette est celui de l'affichage. Les noms s'affichent tels qu'ils sont écrits ici : ce sont eux
qu'une voie utilise.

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
| `color` | oui | un nom de la palette (`"orange"`), un code hexadécimal (`"#73339c"`), ou deux couleurs pour une voie bicolore (`["noir", "blanc"]`) |
| `grade` | non | la cotation : `"6a+"`. Sans cotation, la voie est « pas encore cotée » |
| `name` | non | le nom de la voie |
| `setter` | non | l'ouvreur |
| `date` | non | la date d'ouverture, année puis mois : `"2026-08"` |
| `instructions` | non | les consignes de la voie, en liste, même s'il n'y en a qu'une : `["Sans colo"]` |

Règles :

- **Une seule voie d'une couleur donnée sur une ligne** : c'est la ligne et la couleur qui
  reconnaissent une voie. C'est ce qui lui garde son chemin dans QuickDrawn quand on recharge le
  fichier.
- **Pas de profil** : il se règle dans QuickDrawn, sur la ligne ou sur la voie.
- **Pas de relais** : une voie finit sur le relais de sa ligne. Les cas particuliers (relais d'une
  branche, dégaine d'une ligne voisine) se règlent dans QuickDrawn, en lui choisissant un autre
  chemin.
- Pour reconnaître une couleur, les majuscules et les accents ne comptent pas : `"Gris foncé"` et
  `"gris fonce"` désignent la même couleur.
- Une couleur donnée par son seul code hexadécimal, absente de la palette : QuickDrawn demandera son
  nom.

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
- Il signale ce qui n'est pas repris : les profils, et les voies qui finissent sur un autre relais
  que celui de leur ligne. Les deux se règlent dans QuickDrawn.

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
| Profil (`vertical - dévers+`) | rien : le profil se règle dans QuickDrawn, sur la ligne ou sur la voie |
| Relais | rien : à régler dans QuickDrawn |
