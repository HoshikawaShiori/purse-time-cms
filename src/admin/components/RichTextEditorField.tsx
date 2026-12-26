import React, { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import {
  Bold,
  Code2,
  Eye,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Underline as UnderlineIcon,
} from 'lucide-react';
import { useAdminDialog } from './AdminDialogContext';

interface RichTextEditorFieldProps {
  label: string;
  value: string;
  onChange: (html: string) => void;
  helpText?: string;
  minHeightClass?: string;
}

/**
 * Open-source TipTap WYSIWYG editor with a 1-click Visual | HTML source toggle.
 * Designed for non-technical editors following Jakob's Law (familiar formatting toolbar).
 */
export const RichTextEditorField: React.FC<RichTextEditorFieldProps> = ({
  label,
  value,
  onChange,
  helpText,
  minHeightClass = 'min-h-32',
}) => {
  const { prompt } = useAdminDialog();
  const [mode, setMode] = useState<'visual' | 'html'>('visual');
  const [htmlDraft, setHtmlDraft] = useState(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
        },
      }),
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      setHtmlDraft(html);
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: `${minHeightClass} w-full px-3 py-2.5 font-sans text-sm leading-relaxed text-ink focus:outline-none rich-prose`,
      },
    },
  });

  useEffect(() => {
    setHtmlDraft(value);
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  const handleLink = async () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = await prompt({
      title: previousUrl ? 'Edit Link' : 'Insert Link',
      message: 'Enter an internal showroom path (e.g. /gallery) or a full external URL.',
      label: 'Destination URL',
      defaultValue: previousUrl || 'https://',
      placeholder: '/gallery or https://...',
      confirmLabel: 'Apply Link',
      allowEmptySubmit: true,
      secondaryActionLabel: previousUrl ? 'Remove Link' : undefined,
    });
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const switchMode = (next: 'visual' | 'html') => {
    if (next === 'visual' && editor) {
      editor.commands.setContent(htmlDraft || '', { emitUpdate: false });
      onChange(htmlDraft);
    }
    setMode(next);
  };

  const toolBtn = (active: boolean) =>
    `inline-grid h-8 w-8 cursor-pointer place-items-center transition-colors ${
      active
        ? 'bg-[#122A55] text-white'
        : 'text-ink-2 hover:bg-raised hover:text-ink'
    }`;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-sans text-xs font-medium text-heading">{label}</span>
        <div
          className="inline-flex border border-hairline bg-subtle p-0.5 text-[11px]"
          role="group"
          aria-label="Editor mode"
        >
          <button
            type="button"
            onClick={() => switchMode('visual')}
            className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 font-medium transition-colors ${
              mode === 'visual' ? 'bg-surface text-heading shadow-xs' : 'text-ink-3 hover:text-ink'
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Visual
          </button>
          <button
            type="button"
            onClick={() => switchMode('html')}
            className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 font-medium transition-colors ${
              mode === 'html' ? 'bg-surface text-heading shadow-xs' : 'text-ink-3 hover:text-ink'
            }`}
          >
            <Code2 className="h-3 w-3" aria-hidden="true" />
            HTML
          </button>
        </div>
      </div>

      <div className="border border-control bg-surface">
        {mode === 'visual' && editor && (
          <div className="flex flex-wrap items-center gap-0.5 border-b border-hairline bg-subtle px-1.5 py-1">
            <button
              type="button"
              title="Bold"
              aria-label="Bold"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={toolBtn(editor.isActive('bold'))}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Italic"
              aria-label="Italic"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={toolBtn(editor.isActive('italic'))}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Underline"
              aria-label="Underline"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={toolBtn(editor.isActive('underline'))}
            >
              <UnderlineIcon className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-hairline" aria-hidden="true" />
            <button
              type="button"
              title="Bullet list"
              aria-label="Bullet list"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={toolBtn(editor.isActive('bulletList'))}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Numbered list"
              aria-label="Numbered list"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={toolBtn(editor.isActive('orderedList'))}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Quote"
              aria-label="Quote"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={toolBtn(editor.isActive('blockquote'))}
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Insert link"
              aria-label="Insert link"
              onClick={() => void handleLink()}
              className={toolBtn(editor.isActive('link'))}
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-hairline" aria-hidden="true" />
            <button
              type="button"
              title="Clear formatting"
              aria-label="Clear formatting"
              onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
              className={toolBtn(false)}
            >
              <RemoveFormatting className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {mode === 'visual' ? (
          <EditorContent editor={editor} />
        ) : (
          <textarea
            value={htmlDraft}
            onChange={(e) => {
              setHtmlDraft(e.target.value);
              onChange(e.target.value);
            }}
            rows={6}
            spellCheck={false}
            className={`${minHeightClass} w-full resize-y bg-[#1A1918] p-3 font-mono text-xs leading-relaxed text-[#F2EDE4] focus:outline-none`}
            aria-label={`${label} HTML source`}
          />
        )}
      </div>

      {helpText && <p className="font-sans text-[11px] text-ink-3">{helpText}</p>}
    </div>
  );
};
