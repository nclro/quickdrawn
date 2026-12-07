# Ce qui reste à faire

Les travaux prévus, et pas encore faits. Ce qui est fait sort de la liste ; les étapes déjà faites
sont dans `projet.md` (« Où en est le projet »), les défauts constatés dans `anomalies.md`, et ce qui
reste à décider dans `besoins.md` (« Questions ouvertes »).

## Les étapes

- **Ouverture du fichier** :
  - ouvrir les images HEIC et TIFF ; aujourd'hui, un message demande de convertir l'image ;
  - ouvrir un `plan.json` du site.
- **Réglage de la détection** :
  - reprendre les réglages d'un autre projet ;
  - plus tard, si ce n'est pas trop complexe, lire des lignes déjà dessinées sur un plan.
- **Lignes** :
  - le tracé automatique des grandes voies. Aujourd'hui, une colonne s'arrête au premier relais :
    les longueurs au-dessus se relient à la main. À essayer sur la photo d'une vraie grande voie ;
  - des essais sur d'autres murs.
- **Profils** : des essais sur des photos, où un pan n'est pas d'une teinte unie.
- **Voies** : des essais sur d'autres murs.

## Les photos

Elles sont bien plus difficiles que les plans (voir `anomalies.md`). Pistes, dans l'ordre :

- comparer les points en couleur plutôt qu'en gris ;
- des conseils de prise de vue : de face, de loin, en pleine résolution, un pan par photo ;
- plus tard, accepter les dégaines penchées, ou corriger la perspective.

## La mise à disposition

- Décider comment lancer QuickDrawn sur l'ordinateur (la question ouverte de `besoins.md`).
- Ajouter le fichier `LICENSE` : la licence est la GNU GPL version 3, annoncée dans les `README`.
- Publier le dépôt sur GitHub. Avant, relancer la recherche des mots interdits sur tout
  l'historique, pas seulement sur la dernière version (voir « Ce qui ne se publie jamais » dans
  `contribuer.md`).

## Le code

Des simplifications vues le 07/12/2026, mises de côté parce qu'elles touchent beaucoup de fichiers :

- **Les règles du reliage depuis un relais** (vers le haut ou vers le bas selon le premier point
  cliqué, les lignes que l'on peut rejoindre en descendant) sont dans
  `src/ui/LinesEditor.svelte` : les déplacer dans le moteur, pour pouvoir les tester.
- **Une voie placée recopie des champs de sa longueur** sous d'autres noms (`isFromDisc` pour
  `isFromFoot`, `path` pour `points`) : elle porterait plutôt la longueur entière
  (`src/engine/routes/wallRoutes.ts`).
- **Les noms des relais et ceux des chemins** sont donnés par deux passes, dans
  `src/engine/lines/anchorNames.ts` et `src/engine/lines/pitches.ts` : une seule passe les
  donnerait ensemble, et dirait de chaque longueur si son nom est déjà sur le plan (sur le disque
  ou au-dessus du relais).
