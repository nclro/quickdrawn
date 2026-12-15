import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readPng } from '../detection/readPng';
import { bytesFromBase64 } from '../project/base64';
import { readWrittenProject } from '../project/projectFormat';
import { exportedPlan, planText } from './planExport';

/** A text file of the repository, with the ends of line git gives it on any computer. */
const published = (path: string): string => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

it('output/ is what the published example (input/plan.quickdrawn) exports', () => {
  const { image, ...written } = JSON.parse(published('input/plan.quickdrawn'));
  const { work } = readWrittenProject(written);
  const { width, height } = readPng(bytesFromBase64(image.base64));
  const plan = exportedPlan(work.wall!, work.profiles, { image: { width, height }, framing: work.framing });
  expect(planText(plan)).toBe(published('output/plan.json'));
  expect(work.routes.file!.text).toBe(published('output/routes.json'));
  expect(work.routes.file!.text).toBe(published('input/plan.routes.json'));
});
