import React, { useMemo, useState } from 'react';
import { 
  Copy, 
  Check, 
  FileCode, 
  Info
} from 'lucide-react';
import type { PullRequestFileChange } from '../../types/git';
import { highlightCodeLine } from '../../utils/syntaxHighlight';

interface PRDiffViewerProps {
  file: PullRequestFileChange | null;
  diffMode?: 'unified' | 'split';
  onChangeDiffMode?: (mode: 'unified' | 'split') => void;
}

interface ParsedDiffLine {
  id: string;
  type: 'header' | 'add' | 'delete' | 'context';
  oldLineNumber: number | null;
  newLineNumber: number | null;
  content: string;
}

export const PRDiffViewer: React.FC<PRDiffViewerProps> = ({
  file,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyPath = () => {
    if (!file) return;
    navigator.clipboard.writeText(file.filename);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Parse unified git patch
  const unifiedLines: ParsedDiffLine[] = useMemo(() => {
    if (!file || !file.patch) return [];

    const lines = file.patch.split('\n');
    const result: ParsedDiffLine[] = [];

    let currentOld = 0;
    let currentNew = 0;
    let hasReachedHunk = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith('@@')) {
        hasReachedHunk = true;
        // Hunk header: @@ -oldStart,oldCount +newStart,newCount @@
        // Also supports combined diff @@@ -...,... +newStart,newCount @@@
        const newMatch = line.match(/\+(\d+)(?:,\d+)?\s*@@/);
        const oldMatch = line.match(/-(\d+)(?:,\d+)?/);
        if (oldMatch) {
          currentOld = parseInt(oldMatch[1], 10);
        }
        if (newMatch) {
          currentNew = parseInt(newMatch[1], 10);
        }
        result.push({
          id: `hunk-${i}`,
          type: 'header',
          oldLineNumber: null,
          newLineNumber: null,
          content: line,
        });
        continue;
      }

      // If we haven't reached the first hunk yet, ignore git diff headers (diff --git, index, ---, +++, etc.)
      if (!hasReachedHunk) {
        continue;
      }

      // Ignore git "\ No newline at end of file"
      if (line.startsWith('\\ No newline')) {
        continue;
      }

      if (line.startsWith('+')) {
        const markerCount = line.startsWith('++') ? 2 : 1;
        result.push({
          id: `line-${i}`,
          type: 'add',
          oldLineNumber: null,
          newLineNumber: currentNew,
          content: line.slice(markerCount),
        });
        currentNew++;
      } else if (line.startsWith('-')) {
        const markerCount = line.startsWith('--') ? 2 : 1;
        result.push({
          id: `line-${i}`,
          type: 'delete',
          oldLineNumber: currentOld,
          newLineNumber: null,
          content: line.slice(markerCount),
        });
        currentOld++;
      } else {
        // Context line
        let content = line;
        if (content.startsWith('  ')) {
          content = content.slice(2);
        } else if (content.startsWith(' ')) {
          content = content.slice(1);
        }
        result.push({
          id: `line-${i}`,
          type: 'context',
          oldLineNumber: currentOld,
          newLineNumber: currentNew,
          content,
        });
        currentOld++;
        currentNew++;
      }
    }

    return result;
  }, [file]);

  if (!file) {
    return (
      <div className="pr-diff-viewer pr-diff-empty-container">
        <div className="pr-diff-empty-state">
          <FileCode size={36} style={{ opacity: 0.3, marginBottom: '12px' }} />
          <h3>No file selected</h3>
          <p>Select a file from the changed files list on the left to review its diff.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pr-diff-viewer">
      {/* Diff Header */}
      <div className="pr-diff-header">
        <div className="pr-diff-header-fileinfo">
          <FileCode size={13} style={{ color: "var(--accent-purple-bright)", flexShrink: 0 }} />
          <span className="pr-diff-filename" title={file.filename}>
            {file.filename}
          </span>
          <button
            type="button"
            className="pr-diff-copy-btn"
            onClick={handleCopyPath}
            title="Copy file path"
          >
            {copied ? <Check size={12} style={{ color: 'var(--color-staged)' }} /> : <Copy size={12} />}
          </button>
          <div className="pr-diff-stats">
            {file.additions > 0 && (
              <span className="pr-diff-stat-add">+{file.additions}</span>
            )}
            {file.deletions > 0 && (
              <span className="pr-diff-stat-del">-{file.deletions}</span>
            )}
          </div>
        </div>
      </div>

      {/* Diff Canvas / Content */}
      <div className="pr-diff-content">
        {!file.patch || unifiedLines.length === 0 ? (
          <div className="pr-diff-no-patch">
            <Info size={28} style={{ opacity: 0.5, marginBottom: '8px' }} />
            <h4>No patch available for this file</h4>
            <p>This file might be a binary file, large asset, or was renamed without content changes.</p>
          </div>
        ) : (
          <div className="pr-diff-unified-table">
            {unifiedLines.map((line) => {
              if (line.type === 'header') {
                return (
                  <div key={line.id} className="pr-diff-hunk-header">
                    <span className="pr-diff-hunk-text">{line.content}</span>
                  </div>
                );
              }

              const rowClass =
                line.type === 'add'
                  ? 'pr-diff-row-add'
                  : line.type === 'delete'
                  ? 'pr-diff-row-del'
                  : 'pr-diff-row-ctx';

              return (
                <div key={line.id} className={`pr-diff-row ${rowClass}`}>
                  <div className="pr-diff-line-num pr-diff-old-num">
                    {line.oldLineNumber || ''}
                  </div>
                  <div className="pr-diff-line-num pr-diff-new-num">
                    {line.newLineNumber || ''}
                  </div>
                  <div className="pr-diff-marker">
                    {line.type === 'add' ? '+' : line.type === 'delete' ? '-' : ' '}
                  </div>
                  <div className="pr-diff-code-line">
                    {highlightCodeLine(line.content)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PRDiffViewer;
