import { describe, expect, it } from 'vitest';
import { JsonSyntaxError, parseJsonWithLines, type JsonSyntaxProblem } from './jsonWithLines';

const TEXT = `{
  "format": "quickdrawn-routes",
  "colors": {"rouge": "#d22027"},
  "routes": [
    {"line": 24, "color": ["noir", "blanc"]},
    {
      "line": 26,
      "grade": "5c\\u002b", "ok": true, "none": null, "height": -1.5e2
    }
  ]
}`;

function failureOf(text: string): { problem: JsonSyntaxProblem; line: number; column: number } {
  try {
    parseJsonWithLines(text);
  } catch (error) {
    if (error instanceof JsonSyntaxError) return { problem: error.problem, line: error.line, column: error.column };
    throw error;
  }
  throw new Error('The text was read');
}

describe('JSON with lines', () => {
  it('reads what JSON.parse reads', () => {
    expect(parseJsonWithLines(TEXT).value).toEqual(JSON.parse(TEXT));
    expect(parseJsonWithLines('﻿[1, "a"]').value).toEqual([1, 'a']);
  });

  it('tells the line of each value, by its place', () => {
    const { lines } = parseJsonWithLines(TEXT);
    expect(lines.get('')).toBe(1);
    expect(lines.get('colors.rouge')).toBe(3);
    expect(lines.get('routes[0]')).toBe(5);
    expect(lines.get('routes[0].color[1]')).toBe(5);
    expect(lines.get('routes[1]')).toBe(6);
    expect(lines.get('routes[1].line')).toBe(7);
    expect(lines.get('routes[1].grade')).toBe(8);
    expect(lines.has('routes[1].name')).toBe(false);
  });

  it('tells where a mistake is, and the usual ones by what they are', () => {
    expect(failureOf('{\n  "a": [1, 2,]\n}')).toEqual({ problem: { kind: 'trailingComma' }, line: 2, column: 13 });
    expect(failureOf('{\n  "a": 1\n  "b": 2\n}')).toEqual({ problem: { kind: 'unexpected', character: '"' }, line: 3, column: 3 });
    expect(failureOf('{"a": « rouge »}')).toEqual({ problem: { kind: 'unexpected', character: '«' }, line: 1, column: 7 });
    expect(failureOf('{"a": "rouge}\n')).toEqual({ problem: { kind: 'textNotClosed' }, line: 1, column: 14 });
    expect(failureOf('{"a": "ro\tuge"}')).toEqual({ problem: { kind: 'controlInText' }, line: 1, column: 10 });
    expect(failureOf('{"a": [1, 2]')).toEqual({ problem: { kind: 'end' }, line: 1, column: 13 });
    expect(failureOf('{"a": 1} x')).toEqual({ problem: { kind: 'unexpected', character: 'x' }, line: 1, column: 10 });
  });
});
