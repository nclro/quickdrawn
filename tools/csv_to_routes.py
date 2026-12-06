#!/usr/bin/env python3
"""Convert a routes CSV into a QuickDrawn routes file (JSON).

The input is a CSV with one row per route, columns
Ligne;Cotation;Couleur;Nom;Ouvreur;Date;Consignes;Consigne de la ligne;Profil;Relais,
UTF-8 (with or without BOM), ";" as separator. Its colour names are looked up in a palette file
(JSON: {key: {"nom": name, "hex": code}}, keys starting with "_" ignored). The output format is
described in docs/format-voies.md.

Usage:
    python3 tools/csv_to_routes.py voies.csv couleurs.json -o voies.json [--wall "Grand mur"]

The Relais column gives "anchor" when it is not the number of the line: the name of the anchor of a
branch, such as 24b, as QuickDrawn shows it at the step of the lines.

Not carried over, and reported on the terminal: the Profil column, as profiles are set in
QuickDrawn, on the line or on the route.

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


def convert(rows, lookup):
    """CSV rows -> (lines, routes, problems, notes)."""
    lines, routes, problems, notes = {}, [], [], []
    with_profile = sum(1 for row in rows if row['Profil'].strip())
    if with_profile:
        notes.append(f'{with_profile} routes have a profile in the CSV (not in the file: profiles are set in QuickDrawn)')
    seen = set()
    for number, row in enumerate(rows, start=2):   # row 1 is the header
        where = f'CSV row {number}'
        line = int(row['Ligne'])
        color = lookup.get(plain(row['Couleur']))
        if color is None:
            problems.append(f"{where}: unknown colour « {row['Couleur']} »")
            continue
        if (line, color) in seen:
            problems.append(f'{where}: line {line} already has a {color} route')
        seen.add((line, color))

        route = {'line': line}
        anchor = row['Relais'].strip()
        if anchor and anchor != str(line):
            route['anchor'] = anchor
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
    out.append('  "routes": [')
    routes = document['routes']
    out += [f'    {one(r)}' + (',' if i < len(routes) - 1 else '') for i, r in enumerate(routes)]
    out.append('  ]')
    out.append('}')
    return '\n'.join(out) + '\n'


def check(path, rows, lookup):
    """Read the written file back and compare each route with its CSV row."""
    document = json.load(open(path, encoding='utf-8'))
    routes = document['routes']
    assert len(routes) == len(rows), 'number of routes'
    for route, row in zip(routes, rows):
        line = document['lines'].get(str(route['line']), {})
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
            'Ligne': str(route['line']),
            'Relais': route.get('anchor', ''),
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
    parser.add_argument('-o', '--output', required=True, help='QuickDrawn routes file to write (JSON)')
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
    document.update(colors=colors, lines=lines, routes=routes)
    with open(args.output, 'w', encoding='utf-8') as f:
        f.write(dump(document))
    count = check(args.output, rows, lookup)
    print(f'{args.output}: {count} routes on {len({r["line"] for r in routes})} lines, '
          f'{len(colors)} colours; checked against the CSV')
    for note in notes:
        print('  note:', note)


if __name__ == '__main__':
    main()
