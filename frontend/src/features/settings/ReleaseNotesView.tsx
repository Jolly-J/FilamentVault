/**
 * 文件职责：零依赖、无 dangerouslySetInnerHTML 的安全 Markdown 渲染器，用于优雅展示 GitHub Release 更新日志。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：纯展示组件，仅渲染受限白名单 React 元素；外链交由调用方 onOpenLink 安全打开。
 */
import type { ReactNode } from 'react';

interface ReleaseNotesViewProps {
  content: string;
  onOpenLink: (url: string) => void;
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<>)]+)/g;

/** 渲染行内加粗、行内代码、Markdown 链接与裸 URL。 */
function renderInline(text: string, onOpenLink: (url: string) => void, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  INLINE_PATTERN.lastIndex = 0;
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={key} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground/90">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (m) {
        nodes.push(
          <button
            key={key}
            type="button"
            onClick={() => onOpenLink(m[2])}
            className="cursor-pointer underline decoration-primary/50 underline-offset-2 text-primary hover:decoration-primary"
          >
            {m[1]}
          </button>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => onOpenLink(token)}
          className="cursor-pointer break-all underline decoration-primary/50 underline-offset-2 text-primary hover:decoration-primary"
        >
          {token}
        </button>,
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

export function ReleaseNotesView({ content, onOpenLink }: ReleaseNotesViewProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-border/60" />);
      i += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const cls = level <= 2
        ? 'text-[13px] font-semibold tracking-tight text-foreground'
        : 'text-xs font-semibold text-foreground';
      blocks.push(
        <p key={`h-${i}`} className={cls}>
          {renderInline(heading[2], onOpenLink, `h-${i}`)}
        </p>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="rounded-r-lg border-l-2 border-primary/50 bg-primary/5 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground"
        >
          {renderInline(quoteLines.join(' '), onOpenLink, `q-${i}`)}
        </blockquote>,
      );
      continue;
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitTableCells(lines[i]);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(splitTableCells(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="overflow-x-auto rounded-lg border border-border/60">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="bg-muted/60 text-muted-foreground">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="whitespace-nowrap border-b border-border/60 px-2.5 py-1.5 font-medium">
                    {renderInline(cell, onOpenLink, `th-${i}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 align-top leading-relaxed">
                      {renderInline(cell, onOpenLink, `td-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/90">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, onOpenLink, `li-${i}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-foreground/90">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, onOpenLink, `ol-${i}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="text-xs leading-relaxed text-foreground/90">
        {renderInline(trimmed, onOpenLink, `p-${i}`)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-2.5">{blocks}</div>;
}
