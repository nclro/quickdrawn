# Quickdrawn

**English** | [Français](README.fr.md)

From a picture of a climbing wall (plan or photo, PDF included) or a photo of a cliff, Quickdrawn
automatically finds the quickdraws and the anchors, and groups them into lines, multi-pitch ones
included. You then give a profile (slab, vertical, overhang…) to each part of a line, and load the
list of routes to see them drawn on the plan. Everything can be fixed by hand.

<img src="docs/screenshots/routes.en.webp" width="700" alt="The Routes tab of Quickdrawn, on an invented wall">

The screens, tab by tab: [screenshots](docs/screenshots.md) (page in French, each screenshot
also in English).

The result is a `.zip` archive that contains:

- `plan.webp`: the picture of the wall, in WebP format;
- `plan.json`: all the lines, with their points and their profiles;
- `routes.json`: the details of the routes on these lines (grade, colour, setter…).

## Installation

Quickdrawn opens online, at <https://nclro.github.io/quickdrawn/>. It runs in the browser,
without sending anything over the internet.

To run it on your computer, it needs Node.js, in the version given by `.tool-versions` (with
asdf: `asdf plugin add nodejs`, then `asdf install`).

```sh
npm install      # installs the tools, once
npm run dev      # starts Quickdrawn: open the address shown (http://localhost:5173)
```

## Documentation (in French)

- `docs/besoins.md`: what Quickdrawn must do, and why: its steps and its technical choices;
- `docs/projet.md`: the project in detail (progress, folders, commands, how it works);
- `docs/a-faire.md`: what is left to do;
- `docs/anomalies.md`: the known defects, not fixed yet;
- `docs/format-voies.md`: the routes file to write for each wall;
- `docs/format-plan.md`: the plan exported for the club's site;
- `docs/contribuer.md`: the rules for working on Quickdrawn (checks, how the code is written, what
  must never be published).

## License

GNU GPL, version 3 or any later version: the text of version 3 is in `LICENSE`.
