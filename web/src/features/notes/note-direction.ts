"use client";

import { Extension } from '@tiptap/core';

// Persist writing direction on each paragraph, independently of UI language/alignment.
export const NoteDirection = Extension.create({
  name: 'noteDirection',
  addGlobalAttributes() {
    return [{
      types: ['paragraph', 'heading'],
      attributes: {
        dir: {
          default: null,
          parseHTML: (element) => {
            const direction = element.getAttribute('dir') || element.style.direction;
            return ['rtl', 'ltr', 'auto'].includes(direction) ? direction : null;
          },
          renderHTML: (attributes) => attributes.dir ? { dir: attributes.dir } : {},
        },
      },
    }];
  },
});
