import type { JSONContent } from '@tiptap/core';
import { mergeAttributes, Node } from '@tiptap/core';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';

export type ArticleImageLayout = 'center' | 'full';

type ArticleImageAttributes = {
  src: string;
  alt?: string | null;
  title?: string | null;
  caption?: string;
  layout?: ArticleImageLayout;
};

function normalizeImageLayout(layout: unknown): ArticleImageLayout {
  return layout === 'full' ? 'full' : 'center';
}

function parseArticleImageFigure(element: Element): ArticleImageAttributes | false {
  const figure = element as HTMLElement;
  const image = figure.querySelector('img');

  if (!image?.getAttribute('src')) {
    return false;
  }

  const caption = figure.querySelector('figcaption')?.textContent?.trim() ?? '';

  return {
    src: image.getAttribute('src') ?? '',
    alt: image.getAttribute('alt'),
    title: image.getAttribute('title'),
    caption,
    layout: normalizeImageLayout(figure.getAttribute('data-layout')),
  };
}

function parseArticleImageElement(element: Element): ArticleImageAttributes | false {
  const image = element as HTMLElement;

  if (!image.getAttribute('src')) {
    return false;
  }

  return {
    src: image.getAttribute('src') ?? '',
    alt: image.getAttribute('alt'),
    title: image.getAttribute('title'),
    caption: '',
    layout: 'center',
  };
}

export const ArticleImage = Node.create({
  name: 'articleImage',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: null },
      title: { default: null },
      caption: { default: '' },
      layout: { default: 'center' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-type="article-image"]',
        getAttrs: (element) => parseArticleImageFigure(element),
      },
      {
        tag: 'img[src]',
        getAttrs: (element) => parseArticleImageElement(element),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const attrs = HTMLAttributes as ArticleImageAttributes;
    const layout = normalizeImageLayout(node.attrs.layout);
    const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption.trim() : '';

    const figureAttributes = mergeAttributes({
      'data-type': 'article-image',
      'data-layout': layout,
      class: layout === 'full' ? 'article-image article-image-full' : 'article-image article-image-center',
    });

    const imageAttributes = mergeAttributes(
      {
        src: attrs.src,
        alt: attrs.alt ?? undefined,
        title: attrs.title ?? undefined,
        loading: 'lazy',
      },
    );

    if (!caption) {
      return ['figure', figureAttributes, ['img', imageAttributes]];
    }

    return [
      'figure',
      figureAttributes,
      ['img', imageAttributes],
      ['figcaption', { class: 'article-image-caption' }, caption],
    ];
  },
});

export const articleRenderExtensions = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
  }),
  TextAlign.configure({
    types: ['heading', 'paragraph'],
  }),
  ArticleImage,
];

export function createArticleEditorExtensions(placeholder: string) {
  return [
    ...articleRenderExtensions,
    Placeholder.configure({
      placeholder,
      emptyEditorClass: 'is-editor-empty',
    }),
  ];
}

export function parseArticleEditorContent(rawValue: string): JSONContent | string {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return '';
  }

  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return rawValue;
  }

  try {
    const parsed = JSON.parse(trimmed) as JSONContent;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    return rawValue;
  }

  return rawValue;
}

function collectTextFromJson(node: JSONContent | null | undefined, bucket: string[]) {
  if (!node) {
    return;
  }

  if (typeof node.text === 'string') {
    bucket.push(node.text);
  }

  if (node.type === 'articleImage' && typeof node.attrs?.caption === 'string') {
    bucket.push(node.attrs.caption);
  }

  if (Array.isArray(node.content)) {
    node.content.forEach((child) => collectTextFromJson(child, bucket));
  }
}

function textFromHtmlLikeContent(content: string) {
  return content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function countArticleCharacters(content: string) {
  const parsed = parseArticleEditorContent(content);

  if (typeof parsed === 'string') {
    return textFromHtmlLikeContent(parsed).length;
  }

  const textFragments: string[] = [];
  collectTextFromJson(parsed, textFragments);
  return textFragments.join(' ').replace(/\s+/g, ' ').trim().length;
}

export function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
