/**
 * Reading values written by Quickdrawn and read back, from a file or from the browser, or written by
 * hand, as a list of routes, checking each one: a value of the wrong kind is told with its place,
 * such as `wall.points[3].centre.x`, instead of breaking the screen later.
 */

/** A value that is not what it should be, at `place`. */
export class WrongValueError extends Error {
  constructor(readonly place: string) {
    super(`Wrong value at ${place}`);
  }
}

/** A field an object should not have: `field`, in the object at `place`. */
export class UnknownFieldError extends Error {
  constructor(
    readonly place: string,
    readonly field: string,
    /** The fields the object may have. */
    readonly known: string[],
  ) {
    super(`Unknown field ${field} at ${place}`);
  }
}

/** Reads a value, found at `place`, as a T, or throws a WrongValueError. */
export type Reader<T> = (value: unknown, place: string) => T;

export const readNumber: Reader<number> = (value, place) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new WrongValueError(place);
  return value;
};

export const readInteger: Reader<number> = readWhere(readNumber, Number.isInteger);

export const readString: Reader<string> = (value, place) => {
  if (typeof value !== 'string') throw new WrongValueError(place);
  return value;
};

export const readBoolean: Reader<boolean> = (value, place) => {
  if (typeof value !== 'boolean') throw new WrongValueError(place);
  return value;
};

/** Reads a value that must also pass a check, such as a size above 0. */
export function readWhere<T>(read: Reader<T>, isRight: (value: T) => boolean): Reader<T> {
  return (value, place) => {
    const checked = read(value, place);
    if (!isRight(checked)) throw new WrongValueError(place);
    return checked;
  };
}

export function readOneOf<T extends string | number>(choices: readonly T[]): Reader<T> {
  return (value, place) => {
    const choice = choices.find((candidate) => candidate === value);
    if (choice === undefined) throw new WrongValueError(place);
    return choice;
  };
}

export function readNullable<T>(read: Reader<T>): Reader<T | null> {
  return (value, place) => (value === null ? null : read(value, place));
}

/** Reads a value that may be left out: null when it is. */
export function readOptional<T>(read: Reader<T>): Reader<T | null> {
  return (value, place) => (value === undefined ? null : read(value, place));
}

export function readArray<T>(read: Reader<T>): Reader<T[]> {
  return (value, place) => {
    if (!Array.isArray(value)) throw new WrongValueError(place);
    return value.map((item: unknown, index) => read(item, itemPlace(place, index)));
  };
}

/** One reader for each field of a T: TypeScript tells a field added to T and forgotten here. */
export type FieldReaders<T> = { [Field in keyof T]-?: Reader<T[Field]> };

/** Reads an object with the fields of a T; the fields it does not know are left out. */
export function readFields<T>(readers: FieldReaders<T>): Reader<T> {
  return (value, place) => {
    const fields = new Map(objectEntries(value, place));
    const read = Object.entries<Reader<unknown>>(readers).map(([field, readField]) => [field, readField(fields.get(field), fieldPlace(place, field))]);
    // Each field of T was read by its own reader: the object built has the type of T.
    return Object.fromEntries(read) as T;
  };
}

/**
 * Reads the fields of an object as readFields does, and refuses any other with an
 * UnknownFieldError: in a file written by hand, a misspelt field would be left aside without a word.
 */
export function readOnlyFields<T>(readers: FieldReaders<T>): Reader<T> {
  const read = readFields(readers);
  const known = Object.keys(readers);
  return (value, place) => {
    const unknown = objectEntries(value, place).find(([field]) => !known.includes(field));
    if (unknown !== undefined) throw new UnknownFieldError(place, unknown[0], known);
    return read(value, place);
  };
}

/** Reads an object whose fields its writer names, such as the colours of a palette: each one read alike, in their order. */
export function readRecord<T>(read: Reader<T>): Reader<[string, T][]> {
  return (value, place) => objectEntries(value, place).map(([field, item]) => [field, read(item, fieldPlace(place, field))]);
}

function objectEntries(value: unknown, place: string): [string, unknown][] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new WrongValueError(place);
  return Object.entries(value);
}

/** The place of a field of the object at `place`. */
export function fieldPlace(place: string, field: string): string {
  return place === '' ? field : `${place}.${field}`;
}

/** The place of an item of the list at `place`, by its index from 0. */
export function itemPlace(place: string, index: number): string {
  return `${place}[${index}]`;
}
