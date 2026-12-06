/**
 * Reading values written by QuickDrawn and read back, from a file or from the browser, checking each
 * one: a value of the wrong kind is told with its place, such as `wall.points[3].centre.x`, instead
 * of breaking the screen later.
 */

/** A value that is not what it should be, at `place`. */
export class WrongValueError extends Error {
  constructor(readonly place: string) {
    super(`Wrong value at ${place}`);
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

export function readArray<T>(read: Reader<T>): Reader<T[]> {
  return (value, place) => {
    if (!Array.isArray(value)) throw new WrongValueError(place);
    return value.map((item: unknown, index) => read(item, `${place}[${index}]`));
  };
}

/** One reader for each field of a T: TypeScript tells a field added to T and forgotten here. */
export type FieldReaders<T> = { [Field in keyof T]-?: Reader<T[Field]> };

/** Reads an object with the fields of a T; the fields it does not know are left out. */
export function readFields<T>(readers: FieldReaders<T>): Reader<T> {
  return (value, place) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new WrongValueError(place);
    const fields = new Map(Object.entries(value));
    const read = Object.entries<Reader<unknown>>(readers).map(([field, readField]) => [
      field,
      readField(fields.get(field), place === '' ? field : `${place}.${field}`),
    ]);
    // Each field of T was read by its own reader: the object built has the type of T.
    return Object.fromEntries(read) as T;
  };
}
