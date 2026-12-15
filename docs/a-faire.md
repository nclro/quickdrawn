# Ce qui reste à faire

Les travaux prévus, et pas encore faits. Ce qui est fait sort de la liste ; les étapes déjà faites
sont dans `projet.md` (« Où en est le projet »), les défauts constatés dans `anomalies.md`, et ce qui
reste à décider dans `besoins.md` (« Questions ouvertes »).

Chaque entrée porte sa priorité : **P1** bientôt, **P2** utile, **P3** un jour.

## Les étapes

- **Ouverture du fichier** :
  - **P2** ouvrir les images HEIC et TIFF ; aujourd'hui, un message demande de convertir l'image ;
  - **P2** ouvrir un `plan.json` du site.
- **Réglage de la détection** :
  - **P3** reprendre les réglages d'un autre projet ;
  - **P3** plus tard, si ce n'est pas trop complexe, lire des lignes déjà dessinées sur un plan.
- **Lignes** : **P3** le tracé automatique des grandes voies. Aujourd'hui, une colonne s'arrête au
  premier relais : les longueurs au-dessus se relient à la main. À essayer sur la photo d'une vraie
  grande voie.
- **Voies** : **P2** des essais sur d'autres murs.

## Les photos

Elles sont bien plus difficiles que les plans (voir `anomalies.md`). Pistes :

- **P1** des conseils de prise de vue : de face, de loin, en pleine résolution, un pan par photo ;
- **P2** comparer les points en couleur plutôt qu'en gris ;
- **P3** plus tard, accepter les dégaines penchées, ou corriger la perspective.

## La mise à disposition

- **P1** Décider comment lancer Quickdrawn sur l'ordinateur (la question ouverte de `besoins.md`).

## Le code

Des simplifications vues le 07/12/2026, mises de côté parce qu'elles touchent beaucoup de fichiers :

- **P2** **Les règles du reliage depuis un relais** (vers le haut ou vers le bas selon le premier point
  cliqué, les lignes que l'on peut rejoindre en descendant) sont dans
  `src/ui/LinesEditor.svelte` : les déplacer dans le moteur, pour pouvoir les tester.
- **P3** **Une voie placée recopie des champs de sa longueur** sous d'autres noms (`isFromDisc` pour
  `isFromFoot`, `path` pour `points`) : elle porterait plutôt la longueur entière
  (`src/engine/routes/wallRoutes.ts`).
- **P3** **Les noms des relais et ceux des chemins** sont donnés par deux passes, dans
  `src/engine/lines/anchorNames.ts` et `src/engine/lines/pitches.ts` : une seule passe les
  donnerait ensemble, et dirait de chaque longueur si son nom est déjà sur le plan (sur le disque
  ou au-dessus du relais).
