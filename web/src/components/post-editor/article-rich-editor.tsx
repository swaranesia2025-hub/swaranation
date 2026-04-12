'use client';

import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BookOpenText,
  Bold,
  Code2,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Rows3,
  StretchHorizontal,
  Undo2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import api, { uploadApi } from '@/lib/api';
import type { ApiPostListResponse } from '@/types/blog';
import { createArticleEditorExtensions, parseArticleEditorContent } from './article-editor-extensions';

type ToolbarButtonProps = {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  children: React.ReactNode;
};

function ToolbarButton({ onClick, active = false, disabled = false, ariaLabel, children }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant={active ? 'secondary' : 'ghost'}
      size="icon"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={active ? 'bg-[#0644C0]/10 text-[#0644C0]' : ''}
    >
      {children}
    </Button>
  );
}

type ArticleRichEditorProps = {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  disabled?: boolean;
  onUploadStateChange?: (isUploading: boolean) => void;
};

type ReadAlsoArticleItem = {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
};

function mapErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: string }).message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  return 'Gagal memuat daftar artikel.';
}

export function ArticleRichEditor({
  value,
  onChange,
  placeholder = 'Tulis artikelmu di sini...',
  disabled = false,
  onUploadStateChange,
}: ArticleRichEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isReadAlsoDialogOpen, setIsReadAlsoDialogOpen] = useState(false);
  const [readAlsoSearchInput, setReadAlsoSearchInput] = useState('');
  const [readAlsoSearchDebounced, setReadAlsoSearchDebounced] = useState('');
  const [readAlsoPage, setReadAlsoPage] = useState(1);
  const [readAlsoLoading, setReadAlsoLoading] = useState(false);
  const [readAlsoError, setReadAlsoError] = useState<string | null>(null);
  const [readAlsoItems, setReadAlsoItems] = useState<ReadAlsoArticleItem[]>([]);
  const [readAlsoTotalPages, setReadAlsoTotalPages] = useState(1);

  const editor = useEditor({
    extensions: createArticleEditorExtensions(placeholder),
    content: parseArticleEditorContent(value),
    editable: !disabled,
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => {
      onChange(JSON.stringify(currentEditor.getJSON()));
    },
  });

  const editorState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => {
      if (!currentEditor) {
        return {
          isBold: false,
          isItalic: false,
          isParagraph: true,
          isHeadingOne: false,
          isHeadingTwo: false,
          isBulletList: false,
          isOrderedList: false,
          isQuote: false,
          isCodeBlock: false,
          isAlignLeft: false,
          isAlignCenter: false,
          isAlignRight: false,
          isAlignJustify: false,
          canUndo: false,
          canRedo: false,
          isImageActive: false,
          imageLayout: 'center' as 'center' | 'full' | 'left' | 'right',
          imageWidth: '100',
          imageCaption: '',
        };
      }

      return {
        isBold: currentEditor.isActive('bold'),
        isItalic: currentEditor.isActive('italic'),
        isParagraph: currentEditor.isActive('paragraph'),
        isHeadingOne: currentEditor.isActive('heading', { level: 1 }),
        isHeadingTwo: currentEditor.isActive('heading', { level: 2 }),
        isBulletList: currentEditor.isActive('bulletList'),
        isOrderedList: currentEditor.isActive('orderedList'),
        isQuote: currentEditor.isActive('blockquote'),
        isCodeBlock: currentEditor.isActive('codeBlock'),
        isAlignLeft: currentEditor.isActive({ textAlign: 'left' }),
        isAlignCenter: currentEditor.isActive({ textAlign: 'center' }),
        isAlignRight: currentEditor.isActive({ textAlign: 'right' }),
        isAlignJustify: currentEditor.isActive({ textAlign: 'justify' }),
        canUndo: currentEditor.can().chain().focus().undo().run(),
        canRedo: currentEditor.can().chain().focus().redo().run(),
        isImageActive: currentEditor.isActive('articleImage'),
        imageLayout:
          (currentEditor.getAttributes('articleImage').layout as 'center' | 'full' | 'left' | 'right' | undefined) ??
          'center',
        imageWidth: (currentEditor.getAttributes('articleImage').width as string | undefined) ?? '100',
        imageCaption: (currentEditor.getAttributes('articleImage').caption as string | undefined) ?? '',
      };
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const current = JSON.stringify(editor.getJSON());
    if (current === value) {
      return;
    }

    editor.commands.setContent(parseArticleEditorContent(value));
  }, [editor, value]);

  useEffect(() => {
    onUploadStateChange?.(isUploading);
  }, [isUploading, onUploadStateChange]);

  useEffect(() => {
    if (!isReadAlsoDialogOpen) {
      return;
    }

    const timer = setTimeout(() => {
      setReadAlsoPage(1);
      setReadAlsoSearchDebounced(readAlsoSearchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [isReadAlsoDialogOpen, readAlsoSearchInput]);

  useEffect(() => {
    if (!isReadAlsoDialogOpen) {
      return;
    }

    let cancelled = false;

    const loadArticles = async () => {
      setReadAlsoLoading(true);
      setReadAlsoError(null);

      try {
        const response = await api.get<ApiPostListResponse>('/posts', {
          params: {
            page: readAlsoPage,
            limit: 8,
            search: readAlsoSearchDebounced || undefined,
            sort: 'latest',
          },
        });

        if (cancelled) {
          return;
        }

        const mapped = (response.data.data ?? []).map((post) => ({
          id: post.id,
          slug: post.slug,
          title: post.title,
          publishedAt: post.publishedAt,
        }));

        setReadAlsoItems(mapped);
        setReadAlsoTotalPages(Math.max(1, response.data.meta?.totalPages ?? 1));
      } catch (error) {
        if (cancelled) {
          return;
        }

        setReadAlsoItems([]);
        setReadAlsoTotalPages(1);
        setReadAlsoError(mapErrorMessage(error));
      } finally {
        if (!cancelled) {
          setReadAlsoLoading(false);
        }
      }
    };

    void loadArticles();

    return () => {
      cancelled = true;
    };
  }, [isReadAlsoDialogOpen, readAlsoPage, readAlsoSearchDebounced]);

  const uploadAndInsertImage = async (file: File) => {
    if (!editor || disabled) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setUploadError('File harus berupa gambar.');
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      const uploadedUrl = await uploadApi.uploadImage(file);
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'articleImage',
          attrs: {
            src: uploadedUrl,
            caption: '',
            layout: 'center',
          },
        })
        .run();
    } catch {
      setUploadError('Upload gambar gagal. Pastikan ukuran file maksimal 5MB.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFilePick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadAndInsertImage(file);
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    const file = event.dataTransfer.files?.[0];
    if (!file) {
      return;
    }

    event.preventDefault();
    void uploadAndInsertImage(file);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const file = event.clipboardData.files?.[0];
    if (!file) {
      return;
    }

    event.preventDefault();
    void uploadAndInsertImage(file);
  };

  const insertReadAlso = (item: ReadAlsoArticleItem) => {
    if (!editor || disabled) {
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent({
        type: 'articleReadAlso',
        attrs: {
          postId: item.id,
          slug: item.slug,
          title: item.title,
        },
      })
      .run();

    setIsReadAlsoDialogOpen(false);
  };

  if (!editor || !editorState) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-950">
        <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-950">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleFilePick(event)}
      />

      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 p-2 dark:border-white/10">
        <ToolbarButton
          ariaLabel="Paragraf"
          active={editorState.isParagraph}
          onClick={() => editor.chain().focus().setParagraph().run()}
          disabled={disabled}
        >
          <Pilcrow className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Heading 1"
          active={editorState.isHeadingOne}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          disabled={disabled}
        >
          <Heading1 className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Heading 2"
          active={editorState.isHeadingTwo}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
        >
          <Heading2 className="size-4" />
        </ToolbarButton>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-white/10" />

        <ToolbarButton
          ariaLabel="Bold"
          active={editorState.isBold}
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled}
        >
          <Bold className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Italic"
          active={editorState.isItalic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled}
        >
          <Italic className="size-4" />
        </ToolbarButton>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-white/10" />

        <ToolbarButton
          ariaLabel="Bullet list"
          active={editorState.isBulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
        >
          <List className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Ordered list"
          active={editorState.isOrderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
        >
          <ListOrdered className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Blockquote"
          active={editorState.isQuote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={disabled}
        >
          <Quote className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Code block"
          active={editorState.isCodeBlock}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          disabled={disabled}
        >
          <Code2 className="size-4" />
        </ToolbarButton>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-white/10" />

        <ToolbarButton
          ariaLabel="Align left"
          active={editorState.isAlignLeft}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          disabled={disabled}
        >
          <AlignLeft className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Align center"
          active={editorState.isAlignCenter}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          disabled={disabled}
        >
          <AlignCenter className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Align right"
          active={editorState.isAlignRight}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          disabled={disabled}
        >
          <AlignRight className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          ariaLabel="Align justify"
          active={editorState.isAlignJustify}
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          disabled={disabled}
        >
          <AlignJustify className="size-4" />
        </ToolbarButton>

        <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-white/10" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsReadAlsoDialogOpen(true)}
          disabled={disabled}
          className="ml-0.5 rounded-full"
        >
          <BookOpenText className="size-4" />
          Baca Juga
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isUploading}
          className="ml-0.5 rounded-full"
        >
          <ImagePlus className="size-4" />
          {isUploading ? 'Uploading...' : 'Tambah Gambar'}
        </Button>

        <div className="ml-auto flex items-center gap-1">
          <ToolbarButton
            ariaLabel="Undo"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={disabled || !editorState.canUndo}
          >
            <Undo2 className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            ariaLabel="Redo"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={disabled || !editorState.canRedo}
          >
            <Redo2 className="size-4" />
          </ToolbarButton>
        </div>
      </div>

      <div
        className="article-editor"
        onDrop={handleDrop}
        onDragOver={(event) => event.preventDefault()}
        onPaste={handlePaste}
      >
        <EditorContent editor={editor} />
      </div>

      {editorState.isImageActive ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-neutral-900/70">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">Image</p>
          <Button
            type="button"
            variant={editorState.imageLayout === 'left' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => editor.chain().focus().updateAttributes('articleImage', { layout: 'left' }).run()}
            disabled={disabled}
            className="rounded-full"
          >
            <AlignLeft className="size-3.5" /> Left
          </Button>
          <Button
            type="button"
            variant={editorState.imageLayout === 'center' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => editor.chain().focus().updateAttributes('articleImage', { layout: 'center' }).run()}
            disabled={disabled}
            className="rounded-full"
          >
            <Rows3 className="size-3.5" /> Center
          </Button>
          <Button
            type="button"
            variant={editorState.imageLayout === 'right' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => editor.chain().focus().updateAttributes('articleImage', { layout: 'right' }).run()}
            disabled={disabled}
            className="rounded-full"
          >
            <AlignRight className="size-3.5" /> Right
          </Button>
          <Button
            type="button"
            variant={editorState.imageLayout === 'full' ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => editor.chain().focus().updateAttributes('articleImage', { layout: 'full', width: '100' }).run()}
            disabled={disabled}
            className="rounded-full"
          >
            <StretchHorizontal className="size-3.5" /> Full Width
          </Button>

          <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-white/10" />
          
          <div className="flex items-center overflow-hidden rounded-full border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-950">
            {['25', '50', '75', '100'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => editor.chain().focus().updateAttributes('articleImage', { width: w }).run()}
                disabled={disabled}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${editorState.imageWidth === w ? 'bg-slate-100 text-slate-900 dark:bg-neutral-800 dark:text-neutral-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200'}`}
              >
                {w}%
              </button>
            ))}
          </div>

          <Input
            value={editorState.imageCaption}
            onChange={(event) => {
              const currentPos = event.target.selectionStart;
              editor
                .chain()
                .updateAttributes('articleImage', { caption: event.target.value.slice(0, 160) })
                .run();
                
              setTimeout(() => {
                 if (event.target) {
                   event.target.focus();
                   event.target.setSelectionRange(currentPos, currentPos);
                 }
              }, 0);
            }}
            disabled={disabled}
            placeholder="Tambahkan caption gambar (opsional)"
            className="h-8 min-w-[220px] flex-1 bg-white dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-100"
          />
        </div>
      ) : null}

      {uploadError ? <p className="px-3 py-2 text-xs font-medium text-rose-600">{uploadError}</p> : null}
      <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500 dark:border-white/10 dark:text-neutral-400">
        Dukungan drag and drop: tarik gambar ke area editor untuk upload otomatis.
      </p>

      <Dialog
        open={isReadAlsoDialogOpen}
        onOpenChange={(open) => {
          setIsReadAlsoDialogOpen(open);

          if (!open) {
            setReadAlsoSearchInput('');
            setReadAlsoSearchDebounced('');
            setReadAlsoPage(1);
            setReadAlsoError(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-white">Sisipkan Baca Juga</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-neutral-400">
              Pilih artikel yang ingin disematkan di tengah konten.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              value={readAlsoSearchInput}
              onChange={(event) => setReadAlsoSearchInput(event.target.value)}
              placeholder="Cari judul artikel..."
              className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-100"
            />

            {readAlsoError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300">
                {readAlsoError}
              </div>
            ) : null}

            <div className="max-h-[360px] space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-white/10 dark:bg-neutral-950/70">
              {readAlsoLoading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-lg bg-slate-200 dark:bg-neutral-800" />
                ))
              ) : readAlsoItems.length === 0 ? (
                <p className="px-2 py-5 text-center text-sm text-slate-500 dark:text-neutral-400">
                  Artikel tidak ditemukan.
                </p>
              ) : (
                readAlsoItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => insertReadAlso(item)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-[#0644C0]/40 hover:bg-[#f7faff] dark:border-white/10 dark:bg-neutral-900 dark:hover:border-blue-400/40 dark:hover:bg-neutral-800"
                  >
                    <p className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-neutral-100">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">/posts/{item.slug}</p>
                  </button>
                ))
              )}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Halaman {readAlsoPage} dari {readAlsoTotalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={readAlsoLoading || readAlsoPage <= 1}
                  onClick={() => setReadAlsoPage((prev) => Math.max(1, prev - 1))}
                >
                  Prev
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={readAlsoLoading || readAlsoPage >= readAlsoTotalPages}
                  onClick={() => setReadAlsoPage((prev) => Math.min(readAlsoTotalPages, prev + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
