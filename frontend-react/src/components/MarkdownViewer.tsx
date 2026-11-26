import React, { useState } from 'react';
import { Copy, Check, FileText, Code2 } from 'lucide-react';

interface MarkdownViewerProps {
  content: string;
  title?: string;
  className?: string;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ 
  content, 
  title = "Incident Investigation Report",
  className = "" 
}) => {
  const [viewMode, setViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to parse inline styles (bold, code, links)
  const renderInline = (text: string): React.ReactNode => {
    // Clean raw python-style array strings if present e.g. "['item1', 'item2']"
    let cleaned = text.trim();
    if (cleaned.startsWith("['") && cleaned.endsWith("']")) {
      try {
        const items = cleaned.slice(2, -2).split("', '");
        return (
          <ul style={{ margin: '0.25rem 0', paddingLeft: '1.25rem' }}>
            {items.map((it, idx) => (
              <li key={idx} style={{ marginBottom: '0.2rem' }}>{renderInline(it)}</li>
            ))}
          </ul>
        );
      } catch {
        // Fall through
      }
    }

    // Split on bold (**text**) and code (`code`)
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*.*?\*\*|`.*?`)/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(cleaned)) !== null) {
      if (match.index > lastIndex) {
        parts.push(cleaned.substring(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(<strong key={match.index} style={{ color: 'var(--tw-text-primary)', fontWeight: 600 }}>{token.slice(2, -2)}</strong>);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code 
            key={match.index} 
            className="font-mono" 
            style={{ 
              background: 'rgba(6, 182, 212, 0.12)', 
              color: 'var(--tw-accent-cyan)', 
              padding: '0.15rem 0.35rem', 
              borderRadius: '4px',
              fontSize: '0.82em'
            }}
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < cleaned.length) {
      parts.push(cleaned.substring(lastIndex));
    }

    return parts.length > 0 ? parts : cleaned;
  };

  // Line-by-line block parser
  const renderMarkdownBlocks = (md: string) => {
    const lines = md.split('\n');
    const blocks: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Empty line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Horizontal Rule
      if (/^(\*{3,}|-{3,}|_{3,})$/.test(line.trim())) {
        blocks.push(
          <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--tw-border-subtle)', margin: '1rem 0' }} />
        );
        i++;
        continue;
      }

      // Headings
      if (line.startsWith('# ')) {
        blocks.push(
          <h1 key={i} style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--tw-accent-cyan)', margin: '1.25rem 0 0.5rem 0', borderBottom: '1px solid var(--tw-border-subtle)', paddingBottom: '0.4rem' }}>
            {line.substring(2)}
          </h1>
        );
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        blocks.push(
          <h2 key={i} style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--tw-accent-purple)', margin: '1.15rem 0 0.4rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {line.substring(3)}
          </h2>
        );
        i++;
        continue;
      }
      if (line.startsWith('### ')) {
        blocks.push(
          <h3 key={i} style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--tw-accent-cyan)', margin: '0.85rem 0 0.3rem 0' }}>
            {line.substring(4)}
          </h3>
        );
        i++;
        continue;
      }

      // Markdown Table Detection
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          tableLines.push(lines[i].trim());
          i++;
        }

        if (tableLines.length >= 2) {
          const headerRow = tableLines[0].slice(1, -1).split('|').map(c => c.trim());
          const contentRows = tableLines.slice(2).map(r => r.slice(1, -1).split('|').map(c => c.trim()));

          blocks.push(
            <div key={`table-${i}`} style={{ overflowX: 'auto', margin: '0.85rem 0', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
              <table style={{ width: '100%', fontSize: '0.78rem', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ background: '#070b14', borderBottom: '1px solid var(--tw-border-subtle)' }}>
                  <tr>
                    {headerRow.map((h, hIdx) => (
                      <th key={hIdx} style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-accent-cyan)', fontWeight: 600 }} className="font-mono">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {contentRows.map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: rIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)' }}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} style={{ padding: '0.45rem 0.75rem', color: 'var(--tw-text-secondary)' }} className="font-mono">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          continue;
        }
      }

      // Blockquote / Alert
      if (line.startsWith('>')) {
        blocks.push(
          <div key={i} style={{
            borderLeft: '3px solid var(--tw-accent-cyan)',
            background: 'rgba(6, 182, 212, 0.05)',
            padding: '0.65rem 0.85rem',
            margin: '0.65rem 0',
            borderRadius: '0 var(--tw-radius-sm) var(--tw-radius-sm) 0',
            fontSize: '0.82rem',
            color: 'var(--tw-text-secondary)'
          }}>
            {renderInline(line.replace(/^>\s*/, ''))}
          </div>
        );
        i++;
        continue;
      }

      // Unordered List
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        const listItems: string[] = [];
        while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
          listItems.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={`ul-${i}`} style={{ margin: '0.4rem 0 0.75rem 0', paddingLeft: '1.25rem', fontSize: '0.83rem', color: 'var(--tw-text-secondary)', lineHeight: 1.5 }}>
            {listItems.map((item, itemIdx) => (
              <li key={itemIdx} style={{ marginBottom: '0.3rem' }}>
                {renderInline(item)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered / Numbered List
      if (/^\d+\.\s+/.test(line.trim())) {
        const listItems: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push(
          <ol key={`ol-${i}`} style={{ margin: '0.4rem 0 0.75rem 0', paddingLeft: '1.25rem', fontSize: '0.83rem', color: 'var(--tw-text-secondary)', lineHeight: 1.5 }}>
            {listItems.map((item, itemIdx) => (
              <li key={itemIdx} style={{ marginBottom: '0.3rem' }}>
                {renderInline(item)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Regular Paragraph
      blocks.push(
        <p key={i} style={{ fontSize: '0.84rem', color: 'var(--tw-text-secondary)', margin: '0.45rem 0', lineHeight: 1.55 }}>
          {renderInline(line)}
        </p>
      );
      i++;
    }

    return blocks;
  };

  return (
    <div className={`soc-card ${className}`} style={{ gap: '0.75rem' }}>
      {/* Viewer Header with Toolbar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid var(--tw-border-subtle)',
        paddingBottom: '0.65rem',
        flexWrap: 'wrap',
        gap: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={16} style={{ color: 'var(--tw-accent-cyan)' }} />
          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{title}</span>
          <span className="soc-badge soc-badge-muted font-mono" style={{ fontSize: '0.66rem' }}>
            Markdown Format
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {/* View Mode Switcher */}
          <div style={{
            display: 'flex',
            background: 'var(--tw-bg-input)',
            borderRadius: 'var(--tw-radius-sm)',
            padding: '2px',
            border: '1px solid var(--tw-border-subtle)'
          }}>
            <button
              onClick={() => setViewMode('rendered')}
              style={{
                background: viewMode === 'rendered' ? 'var(--tw-accent-cyan)' : 'transparent',
                color: viewMode === 'rendered' ? '#040711' : 'var(--tw-text-muted)',
                border: 'none',
                borderRadius: '3px',
                padding: '0.25rem 0.55rem',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}
            >
              <FileText size={12} />
              <span>Rendered Document</span>
            </button>

            <button
              onClick={() => setViewMode('raw')}
              style={{
                background: viewMode === 'raw' ? 'var(--tw-accent-cyan)' : 'transparent',
                color: viewMode === 'raw' ? '#040711' : 'var(--tw-text-muted)',
                border: 'none',
                borderRadius: '3px',
                padding: '0.25rem 0.55rem',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}
            >
              <Code2 size={12} />
              <span>Raw Markdown Source</span>
            </button>
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="soc-btn soc-btn-secondary"
            style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem' }}
            title="Copy Markdown Source to Clipboard"
          >
            {copied ? <Check size={12} style={{ color: 'var(--tw-accent-emerald)' }} /> : <Copy size={12} />}
            <span>{copied ? 'Copied!' : 'Copy .md'}</span>
          </button>
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'rendered' ? (
        <div style={{
          background: 'var(--tw-bg-card)',
          padding: '1.25rem 1.5rem',
          borderRadius: 'var(--tw-radius-sm)',
          border: '1px solid var(--tw-border-subtle)'
        }}>
          {renderMarkdownBlocks(content)}
        </div>
      ) : (
        <pre 
          className="font-mono" 
          style={{
            background: '#040711',
            padding: '1.25rem',
            borderRadius: 'var(--tw-radius-sm)',
            border: '1px solid var(--tw-border-subtle)',
            fontSize: '0.76rem',
            color: 'var(--tw-text-primary)',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            lineHeight: 1.5,
            margin: 0
          }}
        >
          {content}
        </pre>
      )}
    </div>
  );
};
