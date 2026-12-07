# QuickDrawn

**English** | [Français](README.fr.md)

From a picture of a climbing wall, plan or photo (PDF included), QuickDrawn automatically finds the
quickdraws and the anchors, groups them into lines and draws the path of each route. Everything can
be fixed by hand, then exported for the club's website.

The name plays on *quickdraw* and *quick-drawn*.

## Status

Started on 4 December 2026 for a climbing club. The first six steps work: opening an image or a
PDF and choosing the image of the wall in it; turning it, straightening it and keeping only the wall;
showing a few quickdraws and anchors, so that QuickDrawn finds all the others; then seeing them
grouped into numbered lines, and correcting everything with a click; giving each part of a line
its profile (slab, vertical, overhang…), panel by panel; finally loading the list of routes (a
template to fill in is downloaded from the lines), to see them side by side and in colour as on the site, with the alerts to correct. The work is kept in the
browser on its own, and can be downloaded as a `.quickdrawn` file that opens again on another
computer. The plan and its lines are exported for the club's site, with the image of the wall
and the list of routes. The requirements are written in `docs/besoins.md`.

## Installation

QuickDrawn runs on your computer, in the browser, without sending anything over the internet. It
needs Node.js, in the version given by `.tool-versions` (with asdf:
`asdf plugin add nodejs`, then `asdf install`).

```sh
npm install      # installs the tools, once
npm run dev      # starts QuickDrawn: open the address shown (http://localhost:5173)
```

## Documentation (in French)

- `docs/besoins.md`: what QuickDrawn must do, and why: its steps and its technical choices;
- `docs/projet.md`: the project in detail (progress, folders, commands, how it works);
- `docs/a-faire.md`: what is left to do;
- `docs/anomalies.md`: the known defects, not fixed yet;
- `docs/format-voies.md`: the routes file to write for each wall;
- `docs/format-plan.md`: the plan exported for the club's site;
- `docs/contribuer.md`: the rules for working on QuickDrawn (checks, how the code is written, what
  must never be published).

## License

GNU GPL version 3.
