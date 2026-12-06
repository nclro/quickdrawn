/**
 * JSON read with the line where each of its values starts: a file written by hand is told wrong at
 * its line, where its writer finds it, rather than at a place in the data. JSON.parse tells neither
 * the line of a value nor, the same way in every browser, that of a mistake.
 */
import { fieldPlace, itemPlace } from '../project/checkedReading';

/** What is wrong in a text that should be JSON. */
export type JsonSyntaxProblem =
  /** A comma after the last item of a list or of a group, which JSON does not allow. */
  | { kind: 'trailingComma' }
  | { kind: 'unexpected'; character: string }
  /** A text, between quotes, goes on to the end of its line: its closing quote is missing. */
  | { kind: 'textNotClosed' }
  /** A text holds a character that is not printed, a tab most often, which JSON does not allow. */
  | { kind: 'controlInText' }
  /** The text stops before the end of the JSON: a bracket left open. */
  | { kind: 'end' };

export class JsonSyntaxError extends Error {
  constructor(
    readonly problem: JsonSyntaxProblem,
    /** From 1, as an editor counts them. */
    readonly line: number,
    readonly column: number,
  ) {
    super(`Not JSON at line ${line}, column ${column}: ${problem.kind}`);
  }
}

/**
 * A JSON value, and the line where each of its values starts, by its place, written as the checked
 * reading of values writes it: `routes[3].color`; the whole value is at ''.
 */
export interface JsonWithLines {
  value: unknown;
  lines: Map<string, number>;
}

export function parseJsonWithLines(text: string): JsonWithLines {
  return new JsonParser(text).document();
}

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const LITERALS: [string, unknown][] = [
  ['true', true],
  ['false', false],
  ['null', null],
];
const ESCAPED: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
const UNICODE_ESCAPE = /[0-9a-fA-F]{4}/y;
const UNICODE_ESCAPE_LENGTH = 4;
const HEXADECIMAL = 16;
/** Below the space, characters are controls, which a JSON text never holds as they are. */
const FIRST_PRINTED_CODE = 0x20;
/** A byte order mark, left at the start of a file by some editors: not part of the JSON. */
const BYTE_ORDER_MARK = '﻿';

class JsonParser {
  readonly #text: string;
  readonly #lines = new Map<string, number>();
  #index = 0;
  #line = 1;
  /** Where the line read now starts in the text. */
  #lineStart = 0;

  constructor(text: string) {
    this.#text = text;
  }

  document(): JsonWithLines {
    if (this.#text.startsWith(BYTE_ORDER_MARK)) this.#index = BYTE_ORDER_MARK.length;
    const value = this.#value('');
    this.#skipSpace();
    if (this.#index < this.#text.length) this.#fail();
    return { value, lines: this.#lines };
  }

  #value(place: string): unknown {
    this.#skipSpace();
    this.#lines.set(place, this.#line);
    const character = this.#text[this.#index];
    if (character === '{') return this.#object(place);
    if (character === '[') return this.#array(place);
    if (character === '"') return this.#string();
    NUMBER.lastIndex = this.#index;
    const number = NUMBER.exec(this.#text);
    if (number !== null) {
      this.#index += number[0].length;
      return Number(number[0]);
    }
    const literal = LITERALS.find(([word]) => this.#text.startsWith(word, this.#index));
    if (literal === undefined) this.#fail();
    this.#index += literal[0].length;
    return literal[1];
  }

  #object(place: string): Record<string, unknown> {
    const object: Record<string, unknown> = {};
    this.#index++;
    this.#skipSpace();
    if (this.#take('}')) return object;
    for (;;) {
      this.#skipSpace();
      if (this.#text[this.#index] !== '"') this.#fail();
      const key = this.#string();
      this.#skipSpace();
      if (!this.#take(':')) this.#fail();
      object[key] = this.#value(fieldPlace(place, key));
      if (this.#endOfGroup('}')) return object;
    }
  }

  #array(place: string): unknown[] {
    const array: unknown[] = [];
    this.#index++;
    this.#skipSpace();
    if (this.#take(']')) return array;
    for (;;) {
      array.push(this.#value(itemPlace(place, array.length)));
      if (this.#endOfGroup(']')) return array;
    }
  }

  /** After an item: the end of its group, or a comma before the next item. A comma with no item after it is told where it is, to be taken away. */
  #endOfGroup(closing: string): boolean {
    this.#skipSpace();
    if (this.#take(closing)) return true;
    const [commaLine, commaColumn] = [this.#line, this.#column()];
    if (!this.#take(',')) this.#fail();
    this.#skipSpace();
    if (this.#text[this.#index] === closing) throw new JsonSyntaxError({ kind: 'trailingComma' }, commaLine, commaColumn);
    return false;
  }

  #string(): string {
    let read = '';
    this.#index++;
    for (;;) {
      const character = this.#text[this.#index];
      if (character === undefined || character === '\n' || character === '\r') this.#fail({ kind: 'textNotClosed' });
      if (character.charCodeAt(0) < FIRST_PRINTED_CODE) this.#fail({ kind: 'controlInText' });
      this.#index++;
      if (character === '"') return read;
      if (character !== '\\') {
        read += character;
        continue;
      }
      const escaped = this.#text[this.#index];
      if (escaped === 'u') {
        UNICODE_ESCAPE.lastIndex = this.#index + 1;
        if (UNICODE_ESCAPE.exec(this.#text) === null) this.#fail();
        read += String.fromCharCode(parseInt(this.#text.slice(this.#index + 1, this.#index + 1 + UNICODE_ESCAPE_LENGTH), HEXADECIMAL));
        this.#index += 1 + UNICODE_ESCAPE_LENGTH;
      } else {
        const meant = escaped === undefined ? undefined : ESCAPED[escaped];
        if (meant === undefined) this.#fail();
        read += meant;
        this.#index++;
      }
    }
  }

  #skipSpace(): void {
    for (;;) {
      const character = this.#text[this.#index];
      if (character === '\n') {
        this.#line++;
        this.#lineStart = this.#index + 1;
      } else if (character !== ' ' && character !== '\t' && character !== '\r') return;
      this.#index++;
    }
  }

  #take(character: string): boolean {
    if (this.#text[this.#index] !== character) return false;
    this.#index++;
    return true;
  }

  #column(): number {
    return this.#index - this.#lineStart + 1;
  }

  /** Stops the reading where it is: on the character there, or at the end of the text. */
  #fail(problem?: JsonSyntaxProblem): never {
    const character = this.#text[this.#index];
    const found: JsonSyntaxProblem = problem ?? (character === undefined ? { kind: 'end' } : { kind: 'unexpected', character });
    throw new JsonSyntaxError(found, this.#line, this.#column());
  }
}
