import type { JSONContent } from '@tiptap/core';
import { Extension, mergeAttributes, Node } from '@tiptap/core';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';

export const TabIndent = Extension.create({
  name: 'tabIndent',

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.editor.isActive('bulletList') || this.editor.isActive('orderedList')) {
          return this.editor.chain().focus().sinkListItem('listItem').run();
        }

        return this.editor.commands.insertContent('\u00A0\u00A0\u00A0\u00A0');
      },
      'Shift-Tab': () => {
        if (this.editor.isActive('bulletList') || this.editor.isActive('orderedList')) {
          return this.editor.chain().focus().liftListItem('listItem').run();
        }

        return true;
      },
    };
  },
});

export type ArticleImageLayout = 'center' | 'full' | 'left' | 'right';

type ArticleImageAttributes = {
  src: string;
  alt?: string | null;
  title?: string | null;
  caption?: string;
  layout?: ArticleImageLayout;
  width?: string;
};

type ArticleReadAlsoAttributes = {
  postId?: string | null;
  slug: string;
  title: string;
};

function normalizeImageLayout(layout: unknown): ArticleImageLayout {
  if (layout === 'left') return 'left';
  if (layout === 'right') return 'right';
  if (layout === 'full') return 'full';
  return 'center';
}

function normalizeImageWidth(width: unknown): string {
  if (width === '25' || width === '50' || width === '75' || width === '100') return width;
  return '100';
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
    width: normalizeImageWidth(figure.getAttribute('data-width') || '100'),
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
    width: '100',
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
      width: { default: '100' },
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
    const width = normalizeImageWidth(node.attrs.width);
    const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption.trim() : '';

    let className = 'article-image';
    if (layout === 'full') className += ' article-image-full';
    else if (layout === 'left') className += ' article-image-left';
    else if (layout === 'right') className += ' article-image-right';
    else className += ' article-image-center';

    const figureAttributes = mergeAttributes({
      'data-type': 'article-image',
      'data-layout': layout,
      'data-width': width,
      class: className,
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

function parseArticleReadAlsoElement(element: Element): ArticleReadAlsoAttributes | false {
  const root = element as HTMLElement;
  const link = root.querySelector('a[data-post-slug], a[href]') as HTMLAnchorElement | null;

  if (!link) {
    return false;
  }

  const dataSlug = link.getAttribute('data-post-slug')?.trim();
  const href = link.getAttribute('href')?.trim() ?? '';
  const slugFromHref = href.startsWith('/posts/') ? href.replace('/posts/', '').split('?')[0] : '';
  const slug = (dataSlug || slugFromHref).trim();

  if (!slug) {
    return false;
  }

  const title = (link.textContent ?? '').trim();

  if (!title) {
    return false;
  }

  return {
    postId: link.getAttribute('data-post-id'),
    slug,
    title,
  };
}

export const ArticleReadAlso = Node.create({
  name: 'articleReadAlso',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      postId: { default: null },
      slug: { default: '' },
      title: { default: '' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="article-read-also"]',
        getAttrs: (element) => parseArticleReadAlsoElement(element),
      },
    ];
  },

  renderHTML({ node }) {
    const attrs = node.attrs as ArticleReadAlsoAttributes;
    const safeSlug = String(attrs.slug || '').trim();
    const safeTitle = String(attrs.title || '').trim();

    if (!safeSlug || !safeTitle) {
      return ['div', { 'data-type': 'article-read-also', class: 'article-read-also' }];
    }

    return [
      'div',
      {
        'data-type': 'article-read-also',
        class: 'article-read-also',
      },
      ['span', { class: 'article-read-also-label' }, 'Baca juga:'],
      [
        'a',
        {
          href: `/posts/${safeSlug}`,
          class: 'article-read-also-link',
          'data-post-id': attrs.postId ?? undefined,
          'data-post-slug': safeSlug,
        },
        safeTitle,
      ],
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
  ArticleReadAlso,
];

export function createArticleEditorExtensions(placeholder: string) {
  return [
    ...articleRenderExtensions,
    TabIndent,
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
