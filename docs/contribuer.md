# Contribuer

Ce qu'il faut savoir pour reprendre Quickdrawn ou y travailler : comment installer et vérifier,
comment écrire le code et la documentation, et ce qui ne doit jamais être publié. Ces règles valent
pour tout le monde, qu'on écrive le code soi-même ou avec un assistant de code.

## Avant de commencer

Lire, dans cet ordre :

- `README.fr.md` : la présentation et l'installation ;
- `docs/besoins.md` : ce que doit faire Quickdrawn, et pourquoi ; on y trouve aussi le vocabulaire
  (le nom de chaque chose en français et dans le code) et les choix techniques ;
- `docs/projet.md` : l'avancement, le rangement des dossiers, les commandes, et le fonctionnement de
  chaque étape ;
- `docs/a-faire.md` et `docs/anomalies.md` : ce qui reste à faire, et les défauts connus. Un défaut
  constaté et pas corrigé tout de suite s'y ajoute, avec sa date ; ce qui est fait ou corrigé en
  sort ;
- `docs/format-voies.md` et `docs/format-plan.md` : les fichiers que Quickdrawn lit et écrit.

## Installer

Node.js, dans la version indiquée par `.tool-versions` (avec asdf : `asdf plugin add nodejs`, puis
`asdf install`), puis `npm install`.

TypeScript reste en version 6 (`~6.0.3` dans `package.json`) : `svelte-check`, qui vérifie le code,
ne prend pas encore la version 7. Ne pas accepter une mise à jour qui la ferait monter.

Les outils de `tools/` sont écrits en Python 3 et demandent Pillow et numpy.

## Les images d'essai

Une partie des tests mesure la détection, les lignes et les pans sur les images de `_exemples/`,
chacune avec son tracé de référence. Ce dossier n'est pas publié, car ses images n'ont pas de droits
de diffusion : sans lui, ces tests sont sautés et les autres tournent.

Pour en avoir un, avec deux murs inventés que l'on peut montrer :

```sh
python3 tools/invent_plan.py _exemples
```

L'outil crée le dossier s'il n'existe pas. Pour chaque mur, il écrit l'image (`<nom>.png`), son
tracé de référence (`<nom>.json`), les exemples qu'un utilisateur donnerait (`<nom>.examples.json`)
et les profils de ses lignes (`<nom>.profiles.json`). Il n'écrit que ces fichiers et remplace ceux
qui portent le même nom ; si `_exemples/` existe déjà, lui donner un autre dossier, puis y copier ce
qui manque.

Pour essayer Quickdrawn sur un projet complet : `input/plan.quickdrawn`, l'exemple publié, s'ouvre
comme n'importe quel fichier.

## Vérifier un changement

Avant de proposer un changement, ces trois commandes doivent passer sans erreur :

```sh
npm run check   # types, code inutilisé, textes oubliés dans une langue, erreurs Svelte
npm test        # tests du moteur
npm run build   # construction complète
```

GitHub refait ces vérifications à chaque envoi d'une branche (`.github/workflows/ci.yml`), sans
les mesures sur `_exemples/` ; sur `main`, il publie ensuite Quickdrawn sur GitHub Pages, et
seulement si elles passent. Le résultat se lit dans l'onglet « Actions » du dépôt. GitHub
n'empêche pas d'envoyer sur `main` une branche qui échoue : avant de la fusionner, vérifier dans
cet onglet que ses vérifications sont passées.

Un changement visible se regarde aussi dans le navigateur (`npm run dev`), dans les deux langues.

Pour une capture sans ouvrir de fenêtre, servir la version construite sur un port à part, puis
lancer Firefox sans affichage, avec un profil à part :

```sh
npx vite preview --port 5199 --strictPort
firefox --headless --profile <dossier> --screenshot capture.png --window-size 1400,900 http://localhost:5199/
```

La langue se choisit dans le `user.js` de ce profil (`intl.accept_languages`). Pour un parcours
(choisir un fichier, cliquer), Firefox se pilote par Marionette (`--marionette`). Un deuxième
`npm run dev`, à côté d'un premier déjà ouvert, demande `--bypass-lock`.

Après un changement visible de l'interface, refaire les captures de `docs/screenshots.md` avec
`tools/screenshots.py`, qui pilote Firefox de cette façon (la commande est à la fin de
`docs/screenshots.md`).

## Écrire le code

- **Clair** : des noms complets qui disent ce qu'ils désignent (`quickdraws`, `anchorOfLine`,
  jamais `qd`, `tmp`, `data2`) ; une fonction fait une chose ; on lit le code de haut en bas sans
  sauter.
- **Concis** : pas de code mort, pas de couche ni d'option « au cas où », pas de commentaire qui
  répète le code ; un commentaire dit *pourquoi*, pas *quoi*.
- **Explicite** : TypeScript en mode strict, sans `any` ; types écrits sur les paramètres et les
  retours des fonctions exportées ; pas de nombre magique (une constante nommée, ou un réglage) ;
  pas d'effet caché ; une erreur est signalée, jamais avalée.
- **Réutilisable** : aucune salle en dur (taille d'image, nombre de lignes, couleurs…) ; les données
  restent séparées du code ; un outil ou un réglage utile se garde dans le dépôt, avec une note pour
  s'en resservir.
- **Le moteur ne sait rien de l'écran** : tout ce qui calcule va dans `src/engine/`, et se teste ;
  l'interface (`src/ui/`, `src/App.svelte`) affiche et transmet les clics.
- **Aucun texte directement dans l'écran** : chacun a un nom, dans `src/i18n/fr.ts` et
  `src/i18n/en.ts`.
- **Toute nouvelle étape branche l'annulation** (`src/ui/undoHistory.svelte.ts`,
  `src/ui/UndoButtons.svelte`).
- **Le format des projets (`.quickdrawn`) est en version 1** : ne pas changer cette version sans
  l'avoir décidé avec la personne qui tient le projet.

Quickdrawn s'utilise sur ordinateur : il n'est pas adapté au téléphone, c'est le site du club qui
affiche le résultat. Chaque envoi sur `main` le publie sur GitHub Pages (voir « Choix techniques »
dans `besoins.md`).

## Les langues

- Le code et ses commentaires sont en anglais. Le vocabulaire de `besoins.md` donne le mot anglais
  de chaque chose.
- La documentation (`.md`) est en français, rédigée pour une personne non développeuse. Seule
  exception, `README.md` : la traduction anglaise de `README.fr.md`. Ces deux-là sont courts, disent
  la même chose et se modifient ensemble ; le détail va dans `docs/projet.md`.
- Pas d'écriture inclusive : « référent », jamais « référent·e ».

## Ce qui ne se publie jamais

- **Tout dossier hors git a un nom qui commence par `_`** (règle `_*/` du `.gitignore`). Seuls les
  dossiers dont un outil impose le nom (`node_modules/`, `.idea/`…) y échappent.
- **Rien de `_exemples/`** : ses images d'essai n'ont pas de droits de diffusion. Ce dossier reste
  sur l'ordinateur de la personne qui tient le projet, sans historique ni sauvegarde : ne jamais le
  supprimer ni l'écraser. Son contenu ne se décrit que dans son propre `LISEZMOI.md`, jamais dans un
  fichier suivi par git.
- **Aucune information sur le club ni sur sa salle** dans un fichier suivi par git : ni le nom du
  club, ni celui de la salle, ni celui du constructeur du plan, ni l'adresse du dépôt du site, ni de
  vrais noms de voies ou d'ouvreurs. On écrit « le club », « le site du club », « le plan d'essai »,
  et des noms inventés dans les exemples (« Grand mur »).
- **Avant chaque commit**, `git grep -i -E -f _exemples/mots-interdits.txt` ne doit rien trouver
  dans le contenu des fichiers (ajouter `--untracked` pour ceux pas encore suivis), ni
  `git ls-files --cached --others --exclude-standard | grep -i -E -f _exemples/mots-interdits.txt`
  dans leurs noms. Cette liste des mots à ne jamais publier est elle-même hors git.
- **Les fichiers propres à un poste ou à un outil personnel** restent hors de git. Le `.gitignore`
  publié exclut les plus courants (réglages d'IntelliJ IDEA, sauvegardes d'éditeur, consignes
  privées de Claude Code) ; chacun exclut les autres chez soi, dans `.git/info/exclude`.
- **Les consignes de Claude Code** : celles qui valent pour tous vont dans `CLAUDE.md`, publié ;
  celles d'un poste ou d'une personne dans `CLAUDE.local.md`.

## Git

- Une branche par développement. La personne qui tient le projet regarde le résultat avant qu'il
  entre dans `main`.
- Les messages de commit suivent [Conventional Commits](https://www.conventionalcommits.org/fr/) :
  une première ligne « type(partie): description », par exemple « feat(lignes): commenter les points
  et les lignes ». La description est en français, à l'infinitif, sans majuscule au début ni point
  final ; la ligne fait 72 caractères au plus (50 si possible), les détails vont dans le corps. Les
  messages ne nomment pas l'outil qui a aidé à écrire le code : pas de ligne « Co-Authored-By » ou
  « Generated with » ajoutée automatiquement.
- Le type dit l'intention du commit, un seul par commit :
  - `feat` : une fonction nouvelle ou un changement visible ;
  - `fix` : une correction ;
  - `refactor` : du code réorganisé, sans changement visible ;
  - `docs` : la documentation seule ;
  - `test` : les tests seuls ;
  - `ci` : `.github/` ;
  - `chore` : le reste (`tools/`, le `.gitignore`, la configuration de build, les dépendances).

  Les tests et la doc qui suivent un changement du code vont dans le même commit, sans changer le
  type. Deux intentions font deux commits.
- La partie, facultative, en minuscules et sans espace, dit où porte le changement : une étape
  (`ouverture`, `recadrage`, `détection`, `lignes`, `profils`, `voies`), `export`, `projet`,
  `interface`, ou un document (`contribuer`, `readme`, `à-faire`…). Un `!` après la partie (ou le
  type) signale une rupture : un format de fichier qui change sans rester lisible.
- Le crochet `tools/git-hooks/commit-msg` refuse un message qui n'a pas cette forme, dont la première
  ligne dépasse 72 caractères, ou qui a une ligne « Co-Authored-By » ou « Generated with ». Il
  s'active une fois par clone : `git config --local core.hooksPath tools/git-hooks`. Après toute
  modification du crochet, `sh tools/git-hooks/test-commit-msg.sh` l'essaie.
- L'identité git (`user.name`, `user.email`) se règle dans le dépôt, sans `--global`. Pour ne pas
  publier son adresse, utiliser celle que GitHub fournit (`…@users.noreply.github.com`).
