# Captures d'écran

Les écrans de Quickdrawn, onglet par onglet, sur l'exemple publié : le projet `input/plan.quickdrawn`,
un mur inventé qui ne vient d'aucune vraie salle. Chaque capture existe aussi en anglais : le lien
est sous l'image.

## Ouvrir un fichier

![L'écran d'ouverture](screenshots/open.fr.webp)

Avant les onglets : on choisit ou on dépose une image (plan ou photo), un PDF ou un projet
Quickdrawn (`.quickdrawn`). Le fichier reste sur l'ordinateur.
[En anglais](screenshots/open.en.webp)

## Recadrage

![L'onglet Recadrage](screenshots/framing.fr.webp)

On ne garde que le mur : on glisse les bords du cadre, on tourne l'image d'un quart de tour, ou on
redresse une image penchée. Ici, le cadre laisse de côté la salle autour du mur.
[En anglais](screenshots/framing.en.webp)

## Détection

![L'onglet Détection](screenshots/detection.fr.webp)

Quickdrawn cherche les points qui ressemblent aux exemples entourés : les dégaines en bleu, les
relais en violet. Le curseur de sensibilité garde plus ou moins de points, et les points douteux
sont en orange. Ici : 200 dégaines, 22 relais, aucun douteux.
[En anglais](screenshots/detection.en.webp)

## Lignes

![L'onglet Lignes](screenshots/lines.fr.webp)

Les points sont reliés en lignes, du disque au pied du mur jusqu'au relais. Tout se corrige à la
main : déplacer un point, relier, supprimer, changer une dégaine en relais pour une grande voie. Ici :
22 lignes, dont les grandes voies 2, 4, 5 et 6, la moulinette 22 en pointillés, et des commentaires
(les bulles).
[En anglais](screenshots/lines.en.webp)

## Profils

![L'onglet Profils](screenshots/profiles.fr.webp)

Chaque tronçon de ligne prend la couleur de son profil : dalle, vertical, dévers, dévers+ ou toit.
Un clic sur un disque donne un profil à toute la ligne, un clic sur un pan à tout le pan. Ici :
199 tronçons sur 30 pans.
[En anglais](screenshots/profiles.en.webp)

## Voies

![L'onglet Voies](screenshots/routes.fr.webp)

Une fois la liste des voies chargée, chaque voie est un trait à sa couleur, et le disque porte les
couleurs des voies qui partent du pied. Les alertes montrent ce qui bloquerait l'export. Ici :
59 voies, aucune alerte. Le bouton *Exporter les fichiers*, en haut, fait l'archive pour le site.
[En anglais](screenshots/routes.en.webp)

## Refaire les captures

Après un changement de l'interface, `tools/screenshots.py` refait toutes les captures, en français
et en anglais (1400 × 900 px, au format WebP), dans Firefox sans fenêtre :

```sh
npm run build
npx vite preview --port 5199 --strictPort       # dans un autre terminal
python3 tools/screenshots.py docs/screenshots
```
