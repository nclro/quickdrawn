import type { RouteColour } from '../engine/routes/colours';
import { RouteFileError, type RouteFilePlace, type WrittenRoute } from '../engine/routes/routeFile';
import { translation } from '../i18n/translation.svelte';

/**
 * What is said of a list of routes that could not be loaded: where, as its writer finds it, what is
 * wrong, and what is expected there; or, for a file the browser could not read, why.
 */
export function routeFileFailureText(fileName: string, failure: RouteFileError | { unreadable: string }): string {
  const texts = translation.texts.routes.file;
  if (!(failure instanceof RouteFileError)) return `${texts.failed(fileName)} ${texts.unreadable(failure.unreadable)}`;
  const { problem, line } = failure;
  const where = problem.kind === 'syntax' ? texts.atColumn(line!, problem.column) : line === null ? '' : texts.at(line);
  return `${texts.failed(fileName)} ${where}${whatIsWrong(problem)}`;
}

function whatIsWrong(problem: RouteFileError['problem']): string {
  const texts = translation.texts.routes.file;
  switch (problem.kind) {
    case 'syntax': {
      const syntax = problem.problem;
      return syntax.kind === 'unexpected' ? texts.unexpected(syntax.character) : texts[syntax.kind];
    }
    case 'notRoutes':
      return texts.notRoutes;
    case 'newerVersion':
      return texts.newerVersion(problem.version);
    case 'wrongValue': {
      const what = placeText(problem.place);
      return (problem.isMissing ? texts.missing(what) : texts.wrong(what)) + expectedText(problem.place);
    }
    case 'unknownField':
      return texts.unknownField(problem.field, problem.group === null ? null : placeText(problem.group), problem.known);
  }
}

function placeText(place: RouteFilePlace): string {
  const texts = translation.texts.routes.file;
  switch (place.part) {
    case 'file':
      return texts.fileField(place.field);
    case 'colour':
      return texts.colour(place.name);
    case 'line':
      return texts.line(place.key);
    case 'route':
      return place.field === null ? texts.route(place.rank) : texts.routeField(place.rank, place.field);
  }
}

function expectedText(place: RouteFilePlace): string {
  const expected = translation.texts.routes.file.expected;
  switch (place.part) {
    case 'file':
      return expected[place.field];
    case 'colour':
      return expected.colour;
    case 'line':
      return expected.line;
    case 'route':
      return place.field === null ? expected.route : expected.routeFields[place.field];
  }
}

/** The colours of a route, by their names: a code without a name yet stands for its name. */
export function colourText(colours: RouteColour[]): string {
  return translation.texts.routes.colourNames(colours.map(({ name, hex }) => name ?? hex));
}

/** A route as the alerts and the menu name it: its colours, as written when they are not known, and its grade. */
export function routeText(written: WrittenRoute, colours: RouteColour[] | null): string {
  const texts = translation.texts.routes;
  return texts.routeName(colours === null ? texts.colourNames(written.colours) : colourText(colours), written.grade ?? texts.ungraded);
}

/**
 * What the menu tells of a route under its colour, grade and name: its setter, when it was set, the
 * anchor it ends on when it is not that of its line, and its instructions.
 */
export function routeDetails({ setter, date, instructions }: WrittenRoute, anchor: string | null): string[] {
  const texts = translation.texts.routes;
  return [
    ...(setter === null ? [] : [texts.setter(setter)]),
    ...(date === null ? [] : [texts.setIn(monthText(date))]),
    ...(anchor === null ? [] : [texts.endsOn(anchor)]),
    ...instructions,
  ];
}

/** A month as the list writes it, "2026-08", as the language says it: « août 2026 ». */
function monthText(date: string): string {
  const [year, month] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(translation.language, { month: 'long', year: 'numeric' }).format(new Date(year!, month! - 1));
}
