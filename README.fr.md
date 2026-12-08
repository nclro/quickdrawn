# QuickDrawn

[English](README.md) | **Français**

À partir de l'image d'un mur d'escalade (plan ou photo, PDF compris) ou de la photo d'une falaise,
QuickDrawn repère automatiquement les dégaines et les relais, et les regroupe en lignes, grandes
voies comprises. Vous donnez ensuite un profil (dalle, vertical, dévers…) à chaque portion de ligne,
puis vous chargez la liste des voies pour les voir dessinées sur le plan. Tout se corrige à la main.

<img src="docs/screenshots/routes.fr.webp" width="700" alt="L'onglet Voies de QuickDrawn, sur un mur inventé">

Les écrans, onglet par onglet : [captures d'écran](docs/screenshots.md).

En sortie, vous obtenez une archive `.zip` qui contient :

- `plan.webp` : l'image du mur, au format WebP ;
- `plan.json` : toutes les lignes, avec leurs points et leurs profils ;
- `routes.json` : les informations des voies de ces lignes (cotation, couleur, ouvreur…).

## Installation

QuickDrawn s'ouvre en ligne, à l'adresse <https://nclro.github.io/quickdrawn/>. Il tourne dans
le navigateur, sans rien envoyer sur internet.

Pour le lancer sur votre ordinateur, il demande Node.js, dans la version indiquée par
`.tool-versions` (avec asdf : `asdf plugin add nodejs`, puis `asdf install`).

```sh
npm install      # installe les outils, une seule fois
npm run dev      # lance QuickDrawn : ouvrir l'adresse affichée (http://localhost:5173)
```

## Documentation (en français)

- `docs/besoins.md` : ce que doit faire QuickDrawn, et pourquoi : ses étapes et ses choix techniques ;
- `docs/projet.md` : le projet en détail (avancement, dossiers, commandes, fonctionnement) ;
- `docs/a-faire.md` : ce qui reste à faire ;
- `docs/anomalies.md` : les défauts connus, pas encore corrigés ;
- `docs/format-voies.md` : le fichier des voies à écrire pour chaque mur ;
- `docs/format-plan.md` : le plan exporté pour le site du club ;
- `docs/contribuer.md` : les règles pour travailler sur QuickDrawn (vérifications, écriture du code,
  ce qui ne se publie jamais).

## Licence

GNU GPL, version 3 ou toute version ultérieure : le texte de la version 3 est dans `LICENSE`.
