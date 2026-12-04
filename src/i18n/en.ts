import type { Texts } from './fr';

export const en: Texts = {
  tagline: 'Find the quickdraws and anchors of a climbing wall, then draw its routes.',
  languageChoice: 'Language',
  openFile: {
    title: 'Open the plan or the photo of the wall',
    button: 'Choose a file',
    dropHint: 'or drop it here',
    formats: 'An image (JPEG, PNG, WebP, AVIF, GIF, BMP) or a PDF. The file stays on this computer.',
    opening: 'Opening the file…',
    anotherFile: 'Open another file',
  },
  pdf: {
    choosePage: (fileName) => `${fileName}: choose the image of the wall`,
    readingPages: (done, total) => `Reading the pages: ${done} of ${total}`,
    page: (pageNumber) => `Page ${pageNumber}`,
    embeddedImage: (width, height) => `Its image (${width} × ${height} px)`,
    wholePage: 'The whole page',
    extracting: 'Preparing the image…',
    unreadablePage: 'This page cannot be read.',
  },
  wallImage: {
    fromFile: (fileName) => fileName,
    fromPdfPage: (fileName, pageNumber) => `${fileName}, page ${pageNumber}`,
    size: (width, height) => `${width} × ${height} px`,
  },
  failures: {
    unknownFormat: 'This file is neither an image nor a PDF.',
    unsupportedFormat: (format) => `The ${format} format is not supported yet: save the image as JPEG or PNG.`,
    unreadableImage: 'The browser cannot read this image.',
    unreadablePdf: 'This PDF cannot be read, or is protected by a password.',
    unreadablePdfImage: 'This image of the PDF cannot be read: choose “The whole page” instead.',
    unexpected: (message) => `Unexpected error: ${message}`,
  },
};
