# Le projet en détail

Ce qui est résumé dans le `README` : l'état du projet, le rangement des dossiers, d'où vient
QuickDrawn et ce qu'on en attend. Les besoins détaillés, les étapes et les choix techniques sont dans
**`BESOINS.md`**.

## Où en est le projet

Démarré le 04/12/2026. Rien de nouveau n'est encore écrit, mais le travail fait pour le site du club
est copié ici comme point de départ.

À la racine :

| Fichier | Contenu |
|---|---|
| `README.md`, `README.fr.md` | la présentation courte, en anglais et en français : les deux disent la même chose |
| `BESOINS.md` | ce que doit faire QuickDrawn : vocabulaire, étapes, choix techniques |

| Dossier | Contenu |
|---|---|
| `docs/` | la documentation : ce fichier, et `format-voies.md`, le fichier des voies à écrire pour chaque mur |
| `tools/` | les outils : `csv_to_routes.py` convertit le CSV des voies du site au format de QuickDrawn |
| `_existant/` | l'outil actuel de tracé des lignes, la maquette de la page du topo et son module d'affichage, copiés du site du club ; mode d'emploi et leçons tirées dans `_existant/LISEZMOI.md` |
| `_exemples/` | les plans, photos et captures de murs qui servent aux essais, dont le plan du mur du club, son image `plan-salle.png` et le tracé validé `plan-salle.json` (la référence pour mesurer la détection). Chaque image est décrite dans `_exemples/LISEZMOI.md` |
| `_essais/` | sorties et images de contrôle |

Les dossiers dont le nom commence par `_` restent sur l'ordinateur : ils ne sont pas dans git et ne
seront pas publiés (images sans droits de diffusion, code copié du site).

## D'où il vient

Le site du club a déjà une page de topo qui affiche le plan de son mur avec ses lignes de voies. Le
tracé de ces lignes est fait par `plan-lignes.py`, copié dans `_existant/` :

- il repère les dégaines comme de petites taches sombres, plus hautes que larges ;
- mais les relais, les pieds de ligne et les points de passage des lignes courbes sont donnés à la
  main dans `plan-reglages.json` ;
- les erreurs (bord de panneau pris pour une dégaine) se corrigent en donnant les dégaines à la main,
  en coordonnées de pixels, dans ce même fichier.

QuickDrawn veut aller plus loin : trouver aussi les relais tout seul, marcher sur le plan d'une autre
salle, et retoucher le tracé en cliquant sur l'image plutôt qu'en écrivant des coordonnées.

## Ce qu'on attend

À partir d'une image d'un mur d'escalade, plan ou photo, dans le plus de formats possible (PDF
compris) : détecter les dégaines et les relais de la manière la plus automatique possible, regrouper
les dégaines en lignes, repérer les profils (dalle, vertical, dévers…), retoucher le tracé à la main,
tracer le chemin de chaque voie, puis exporter le tout pour le site du club. Les lignes ne changent
presque jamais ; les voies, tous les quelques mois : QuickDrawn resservira à chaque renouvellement.

## Les exigences

- **Sur ordinateur** : QuickDrawn est un outil de préparation, utilisé sur ordinateur. C'est le site
  du club qui affiche le résultat sur téléphone.
- **En local** : QuickDrawn tourne sur l'ordinateur, dans le navigateur, sans être mis en ligne, et
  n'envoie rien sur internet.
- **Réutilisable** : données séparées du code (rien de propre à une salle dans le code), outils
  gardés dans le dépôt.
