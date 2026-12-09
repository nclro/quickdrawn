#!/usr/bin/env python3
"""Convert a routes CSV into a Quickdrawn routes file (JSON).

The input is a CSV with one row per route, columns
Ligne;Cotation;Couleur;Nom;Ouvreur;Date;Consignes;Consigne de la ligne;Profil;Relais,
UTF-8 (with or without BOM), ";" as separator. Its colour names are looked up in a palette file
(JSON: {key: {"nom": name, "hex": code}}, keys starting with "_" ignored). The output format is
described in docs/format-voies.md.

Usage:
    python3 tools/csv_to_routes.py voies.csv couleurs.json -o voies.json [--wall "Grand mur"]

Each route is on a pitch, named as Quickdrawn names it: a line of one pitch by its number, a branch
of one pitch by the name of its anchor (24b), as the step of the lines shows it. The Relais column
gives this name when it is not the number of the line. A detour of a line up to the anchor of
another line has a name of its own, which the step of the routes writes beside it (1b): the Relais
column gives this name for it, not that of the anchor (2), which is refused. The CSV has a row per
route on one pitch: it does not describe multi-pitch routes.

Not carried over, and reported on the terminal: the Profil column, as profiles are set in
Quickdrawn, on the line or on the route.

The script checks its own output: it reads the JSON back and compares every route with the CSV.
"""
import argparse
import csv
import json
import re
import sys
import unicodedata

COLUMNS = ['Ligne', 'Cotation', 'Couleur', 'Nom', 'Ouvreur', 'Date', 'Consignes',
           'Consigne de la ligne', 'Profil', 'Relais']


def plain(text):
    """Lower case, without accents: how colour names are compared ('Gris foncé' = 'gris fonce')."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if unicodedata.category(c) != 'Mn').lower().strip()


def read_palette(path):
    """Palette file -> (ordered {display name: hex}, {plain name or key: display name})."""
    raw = json.load(open(path, encoding='utf-8'))
    colors, lookup = {}, {}
    for key, entry in raw.items():
        if key.startswith('_'):
            continue
        colors[entry['nom']] = entry['hex']
        lookup[plain(entry['nom'])] = entry['nom']
        lookup[plain(key)] = entry['nom']
    return colors, lookup


def pitch_of(line, relay):
    """The pitch of a route, from its line and its Relais column: the number of the line, or the name
    of a branch or a detour of the line, in small letters (24b, written 24b or 24B); None for the
    anchor of another line."""
    relay = relay.lower()
    if relay in ('', str(line)):
        return str(line)
    return relay if re.fullmatch(rf'{line}[a-z]+', relay) else None


def line_of(pitch):
    """The number of the line of a pitch: 24 for 24b."""
    return int(re.match(r'\d+', pitch)[0])


def convert(rows, lookup):
    """CSV rows -> (lines, routes, problems, notes)."""
    lines, routes, problems, notes = {}, [], [], []
    with_profile = sum(1 for row in rows if row['Profil'].strip())
    if with_profile:
        notes.append(f'{with_profile} routes have a profile in the CSV (not in the file: profiles are set in Quickdrawn)')
    seen = set()
    for number, row in enumerate(rows, start=2):   # row 1 is the header
        where = f'CSV row {number}'
        line = int(row['Ligne'])
        color = lookup.get(plain(row['Couleur']))
        if color is None:
            problems.append(f"{where}: unknown colour « {row['Couleur']} »")
            continue
        relay = row['Relais'].strip()
        pitch = pitch_of(line, relay)
        if pitch is None:
            problems.append(f'{where}: « {relay} » is not a pitch of line {line}: for a detour, give its name (such as {line}b)')
            continue
        if (pitch, color) in seen:
            problems.append(f'{where}: pitch {pitch} already has a {color} route')
        seen.add((pitch, color))

        route = {'pitch': pitch}
        grade = row['Cotation'].strip()
        if grade not in ('', '?'):
            route['grade'] = grade
        route['color'] = color
        for column, field in (('Nom', 'name'), ('Ouvreur', 'setter')):
            if row[column].strip():
                route[field] = row[column].strip()
        date = row['Date'].strip()
        if date:
            m = re.fullmatch(r'(\d{1,2})/(\d{4})', date)
            if not m:
                problems.append(f'{where}: date « {date} » is not MM/YYYY')
            else:
                route['date'] = f'{m[2]}-{int(m[1]):02d}'
        instructions = [c.strip() for c in row['Consignes'].split('/') if c.strip()]
        if instructions:
            route['instructions'] = instructions
        routes.append(route)

        info = lines.setdefault(str(line), {})
        line_instruction = row['Consigne de la ligne'].strip()
        if line_instruction:
            if 'instructions' in info and info['instructions'] != [line_instruction]:
                problems.append(f'{where}: line {line} has two line instructions')
            info.setdefault('instructions', [line_instruction])
    lines = {k: v for k, v in sorted(lines.items(), key=lambda kv: int(kv[0])) if v}
    return lines, routes, problems, notes


def dump(document):
    """JSON text, easy to read and to edit by hand: one colour, one line, one route per text line."""
    one = lambda value: json.dumps(value, ensure_ascii=False)
    out = ['{']
    out.append(f'  "format": {one(document["format"])},')
    out.append(f'  "version": {one(document["version"])},')
    if 'wall' in document:
        out.append(f'  "wall": {one(document["wall"])},')
    for key in ('colors', 'lines'):
        items = list(document[key].items())
        out.append(f'  "{key}": {{')
        out += [f'    {one(k)}: {one(v)}' + (',' if i < len(items) - 1 else '') for i, (k, v) in enumerate(items)]
        out.append('  },')
    out.append('  "pitches": [')
    routes = document['pitches']
    out += [f'    {one(r)}' + (',' if i < len(routes) - 1 else '') for i, r in enumerate(routes)]
    out.append('  ]')
    out.append('}')
    return '\n'.join(out) + '\n'


def check(path, rows, lookup):
    """Read the written file back and compare each route with its CSV row."""
    document = json.load(open(path, encoding='utf-8'))
    routes = document['pitches']
    assert len(routes) == len(rows), 'number of routes'
    for route, row in zip(routes, rows):
        number = line_of(route['pitch'])
        line = document['lines'].get(str(number), {})
        expected = {
            'Ligne': row['Ligne'].strip(),
            'Relais': '' if row['Relais'].strip() == row['Ligne'].strip() else row['Relais'].strip(),
            'Cotation': '' if row['Cotation'].strip() == '?' else row['Cotation'].strip(),
            'Couleur': lookup[plain(row['Couleur'])],
            'Nom': row['Nom'].strip(),
            'Ouvreur': row['Ouvreur'].strip(),
            'Date': row['Date'].strip() and '{:02d}/{}'.format(*map(int, row['Date'].strip().split('/'))),
            'Consignes': ' / '.join(c.strip() for c in row['Consignes'].split('/') if c.strip()),
            'Consigne de la ligne': row['Consigne de la ligne'].strip(),
        }
        found = {
            'Ligne': str(number),
            'Relais': '' if route['pitch'] == str(number) else route['pitch'],
            'Cotation': route.get('grade', ''),
            'Couleur': route['color'],
            'Nom': route.get('name', ''),
            'Ouvreur': route.get('setter', ''),
            'Date': '/'.join(reversed(route['date'].split('-'))) if 'date' in route else '',
            'Consignes': ' / '.join(route.get('instructions', [])),
            'Consigne de la ligne': ' / '.join(line.get('instructions', [])) if row['Consigne de la ligne'].strip() else '',
        }
        for column in expected:
            assert expected[column] == found[column], f"line {row['Ligne']} {row['Couleur']}, {column}: {expected[column]!r} != {found[column]!r}"
    return len(routes)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('csv', help='routes CSV')
    parser.add_argument('colors', help='colour palette (JSON)')
    parser.add_argument('-o', '--output', required=True, help='Quickdrawn routes file to write (JSON)')
    parser.add_argument('--wall', help='name of the wall, written in the file')
    args = parser.parse_args()

    with open(args.csv, encoding='utf-8-sig', newline='') as f:
        rows = list(csv.DictReader(f, delimiter=';'))
    missing = [c for c in COLUMNS if c not in (rows[0] if rows else {})]
    if missing:
        sys.exit(f"{args.csv}: missing columns: {', '.join(missing)}")
    colors, lookup = read_palette(args.colors)
    lines, routes, problems, notes = convert(rows, lookup)
    if problems:
        sys.exit('Nothing written:\n  ' + '\n  '.join(problems))

    document = {'format': 'quickdrawn-routes', 'version': 1}
    if args.wall:
        document['wall'] = args.wall
    document.update(colors=colors, lines=lines, pitches=routes)
    with open(args.output, 'w', encoding='utf-8') as f:
        f.write(dump(document))
    count = check(args.output, rows, lookup)
    print(f'{args.output}: {count} routes on {len({line_of(r["pitch"]) for r in routes})} lines, '
          f'{len(colors)} colours; checked against the CSV')
    for note in notes:
        print('  note:', note)


if __name__ == '__main__':
    main()
