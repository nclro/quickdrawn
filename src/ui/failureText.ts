import type { ExportBlock, ExportRefusal } from '../engine/export/planExport';
import { WEBP_LONGEST_SIDE } from '../engine/export/planImage';
import type { OpenFileFailure } from '../engine/open/wallImage';
import type { ProjectReadingFailure } from '../engine/project/projectFormat';
import { translation } from '../i18n/translation.svelte';

/** The failures of the database of the browser: the work itself goes on. */
export type StorageFailureReason = 'keepFailed' | 'saveFailed' | 'listFailed';
export type Failure = OpenFileFailure | ProjectReadingFailure | { reason: StorageFailureReason | 'unexpected'; message: string };

/** Only the failures that carry a detail need a case: the others are named after their text. */
export function failureText(failure: Failure): string {
  const texts = translation.texts.failures;
  switch (failure.reason) {
    case 'unsupportedFormat':
      return texts.unsupportedFormat(failure.format);
    case 'damagedProject':
      return texts.damagedProject(failure.place);
    case 'keepFailed':
    case 'saveFailed':
    case 'listFailed':
    case 'unexpected':
      return texts[failure.reason](failure.message);
    default:
      return texts[failure.reason];
  }
}

export function exportRefusalText(refusal: ExportRefusal): string {
  const texts = translation.texts.failures;
  switch (refusal.reason) {
    case 'imageTooLarge':
      return texts.imageTooLarge(refusal.size.width, refusal.size.height, WEBP_LONGEST_SIDE);
    case 'linesOutdated':
      return refusal.isLinesStepShown ? texts.linesOutdatedHere : texts.linesOutdated;
    case 'exportBlocked':
      return texts.exportBlocked(
        refusal.blocks.map(exportBlockText),
        refusal.blocks.some((block) => block.kind === 'outsideImage'),
      );
    case 'routeErrors':
      return texts.routeErrors(refusal.count);
  }
}

function exportBlockText(block: ExportBlock): string {
  const texts = translation.texts.exportBlocks;
  return block.kind === 'noLines' ? texts.noLines : texts[block.kind](block.lineNumbers);
}
