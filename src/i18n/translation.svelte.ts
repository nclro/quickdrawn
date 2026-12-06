import { en } from './en';
import { fr, type Texts } from './fr';

export const languages = ['fr', 'en'] as const;
export type Language = (typeof languages)[number];

const textsByLanguage: Record<Language, Texts> = { fr, en };

/** Where the browser keeps the language chosen with the FR / EN buttons, from one visit to the next. */
const CHOSEN_LANGUAGE_KEY = 'quickdrawn.language';

function isLanguage(value: string | null): value is Language {
  return languages.some((language) => language === value);
}

/**
 * The language chosen on an earlier visit. The browser may forbid keeping the data of a site: the
 * language of the browser is then followed, and a choice lasts until the page is closed.
 */
function chosenLanguage(): Language | null {
  try {
    const stored = localStorage.getItem(CHOSEN_LANGUAGE_KEY);
    return isLanguage(stored) ? stored : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/**
 * The first language of the browser that the interface has. English otherwise: it is the language
 * of those who find the code without reading French, such as other clubs.
 */
function preferredLanguage(): Language {
  const browserLanguages = navigator.languages.map((tag) => new Intl.Locale(tag).language);
  return browserLanguages.find(isLanguage) ?? 'en';
}

class Translation {
  #language: Language = $state(chosenLanguage() ?? preferredLanguage());

  get language(): Language {
    return this.#language;
  }

  get texts(): Texts {
    return textsByLanguage[this.#language];
  }

  /** Changes the language of every screen, and keeps the choice for the next visits, if the browser allows it. */
  choose(language: Language): void {
    this.#language = language;
    try {
      localStorage.setItem(CHOSEN_LANGUAGE_KEY, language);
    } catch (error) {
      console.error(error);
    }
  }
}

/** The name of a language, written in that language: the same on every screen. */
export function languageName(language: Language): string {
  return new Intl.DisplayNames([language], { type: 'language' }).of(language) ?? language;
}

/** Current language of the interface and its texts. */
export const translation = new Translation();
