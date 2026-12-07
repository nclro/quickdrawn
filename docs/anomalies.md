# Anomalies connues

Les défauts constatés et pas encore corrigés, avec la date où ils ont été vus. Une anomalie corrigée
sort de la liste, et le message du commit qui la corrige le dit. Ce qui reste à faire, sans être un
défaut, est dans `a-faire.md`.

## Sur les photos, la détection se trompe souvent

*Vu le 06/12/2026, sur deux photos d'essai.*

- Sur un mur vu de face, les colonnes de dégaines sont trouvées et suivies, mais des bouts de corde
  et des bords de prises passent pour des dégaines, et des lignes suivent des cordes pendues.
- Les dégaines d'un pan de couleur foncée sont manquées.
- Sur un mur vu de côté, en forte perspective, presque rien n'est trouvé.
- Aucun réglage de la sensibilité ne sépare les vraies dégaines des fausses.

Le détail est dans `besoins.md` (« Les images d'essai »), les pistes dans `a-faire.md`. Sur un
plan, la détection marche bien.

## Une ligne de texte peut commencer par « : » ou « ; »

*Vu le 07/12/2026, dans l'aide de l'étape « Lignes ».*

Dans les textes en français (l'aide, les menus, les messages), l'espace devant « : », « ; », « ? »
et « ! » est une espace ordinaire : le navigateur peut couper la ligne juste avant le signe, qui se
retrouve seul en début de ligne. Piste : une espace insécable devant ces signes, dans
`src/i18n/fr.ts`.

## Au-delà de 25 branches, une branche est nommée comme un relais intermédiaire

*Vu le 07/12/2026, en relisant le code ; aucun mur n'en a autant.*

Les branches d'une ligne prennent les lettres b à z (24b, 24c… 24z). La 26e prend un nom comme
« 24-27 », de la même forme que les relais entre deux longueurs (24-1), et n'est plus reconnue
comme une branche (`branchLetter` dans `src/engine/lines/anchorNames.ts`).
