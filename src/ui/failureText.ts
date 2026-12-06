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
