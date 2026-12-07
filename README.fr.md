# QuickDrawn

[English](README.md) | **Français**

À partir de l'image d'un mur d'escalade, plan ou photo (PDF compris), QuickDrawn repère
automatiquement les dégaines et les relais, les regroupe en lignes et trace le chemin de chaque voie.
Tout se retouche à la main, puis s'exporte pour le site du club.

Le nom joue sur *quickdraw* (« dégaine » en anglais) et *quick-drawn* (« dessiné vite »).

## Où en est le projet

Démarré le 04/12/2026 pour un club d'escalade. Les six premières étapes fonctionnent : ouvrir
une image ou un PDF et y choisir l'image du mur ; la tourner, la redresser et ne garder que le mur ;
montrer quelques dégaines et relais, pour que QuickDrawn trouve tous les autres ; puis les voir
regroupés en lignes numérotées, et tout corriger au clic ; donner son profil (dalle, vertical,
dévers…) à chaque morceau de ligne, pan par pan ; enfin charger la liste des voies (un modèle à
remplir se télécharge d'après les lignes), pour les voir côte à côte et en couleur comme sur le site, avec les alertes à corriger. Le travail s'enregistre
tout seul dans le navigateur, et se télécharge dans un fichier `.quickdrawn` qui se rouvre sur un
autre ordinateur. Le plan et ses lignes s'exportent pour le site du club, avec l'image du mur
et la liste des voies. Les besoins sont écrits dans `docs/besoins.md`.

## Installation

QuickDrawn tourne sur votre ordinateur, dans le navigateur, sans rien envoyer sur internet. Il
demande Node.js, dans la version indiquée par `.tool-versions` (avec asdf :
`asdf plugin add nodejs`, puis `asdf install`).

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

GNU GPL version 3.
