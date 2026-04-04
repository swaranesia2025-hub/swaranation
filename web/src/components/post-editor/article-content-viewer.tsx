'use client';

import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { articleRenderExtensions, parseArticleEditorContent } from './article-editor-extensions';

type ArticleContentViewerProps = {
  content: string;
  className?: string;
};

export function ArticleContentViewer({ content, className }: ArticleContentViewerProps) {
  const editor = useEditor({
    extensions: articleRenderExtensions,
    content: parseArticleEditorContent(content),
    editable: false,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.commands.setContent(parseArticleEditorContent(content));
  }, [editor, content]);

  if (!editor) {
    return null;
  }

  return <EditorContent editor={editor} className={cn('article-content', className)} />;
}
