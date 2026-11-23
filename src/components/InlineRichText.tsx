import { EditorProvider, Editor, Toolbar, BtnBold, BtnItalic, BtnUnderline, BtnClearFormatting } from 'react-simple-wysiwyg';

/** Tags a title may keep — everything else is stripped. */
const ALLOWED = ['b', 'strong', 'i', 'em', 'u'];

/**
 * Titles are stored in a VARCHAR2(500) column, so pasted rich text (which drags
 * in <span style="font-family:…"> and friends) must be reduced to plain text
 * plus a couple of inline tags. Without this a paste can produce a 1000+ char
 * title and the save fails with ORA-12899.
 */
export function cleanTitleHtml(input: string): string {
  let html = String(input || '');
  // block-level wrappers and line breaks -> spaces (titles are single-line)
  html = html
    .replace(/<\/?(div|p|h[1-6]|ul|ol|li|table|tr|td|blockquote)[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ');
  // drop anything that cannot appear in a title (styles, scripts, comments)
  html = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  // keep only whitelisted tags, and strip every attribute from them
  html = html.replace(/<\/?([a-z0-9]+)[^>]*>/gi, (m, tag: string) => {
    const t = tag.toLowerCase();
    if (!ALLOWED.includes(t)) return '';
    return m.startsWith('</') ? `</${t}>` : `<${t}>`;
  });
  // tidy whitespace and drop empty formatting pairs left behind
  html = html
    .replace(/&nbsp;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/<(b|strong|i|em|u)>\s*<\/\1>/gi, '')
    .trim();
  return html;
}

interface Props {
  label?: string;
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Single-line rich text input (bold / italic / underline only).
 * Used for titles — stores inline HTML in the same string field.
 */
export default function InlineRichText({ label, value, onChange, disabled = false, placeholder }: Props) {
  return (
    <div style={{ opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : undefined }}>
      {label && (
        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 4 }}>
          {label}
        </div>
      )}
      <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, overflow: 'hidden' }}>
        <style>{`
          .inline-rte .rsw-ce {
            min-height: 42px;
            padding: 9px 12px;
            font-size: 0.95rem;
            font-family: inherit;
            font-weight: 600;
            outline: none;
            line-height: 1.4;
          }
          .inline-rte .rsw-ce:focus { background: #fafcff; }
          .inline-rte .rsw-ce p { margin: 0; }
          .inline-rte .rsw-toolbar {
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            padding: 2px 4px;
          }
          .inline-rte .rsw-btn {
            border: none;
            background: transparent;
            border-radius: 6px;
            padding: 3px 7px;
            cursor: pointer;
            font-size: 0.8rem;
            color: #475569;
          }
          .inline-rte .rsw-btn:hover { background: #e2e8f0; color: #1e293b; }
          .inline-rte .rsw-btn[data-active="true"] { background: #dbeafe; color: #1d4ed8; }
        `}</style>
        <div className="inline-rte">
          <EditorProvider>
            <Editor
              value={value || ''}
              placeholder={placeholder}
              onChange={(e: any) => {
                onChange(cleanTitleHtml(e.target.value));
              }}
            >
              <Toolbar>
                <BtnBold />
                <BtnItalic />
                <BtnUnderline />
                <BtnClearFormatting />
              </Toolbar>
            </Editor>
          </EditorProvider>
        </div>
      </div>
    </div>
  );
}
