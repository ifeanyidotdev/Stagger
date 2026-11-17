import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  GitBranch,
  GitCommit,
  Globe,
  RefreshCw,
  Search,
  Copy,
  Check,
  GitPullRequest,
  FileCode,
  Calendar,
  User,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import type { CommitInfo, GitCliResult, PullRequestFileChange } from '../../types/git';
import PRDiffViewer from '../pr/PRDiffViewer';

interface BranchLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchName: string;
  isRemote?: boolean;
  repoPath: string;
  currentBranch?: string;
  onCheckoutBranch?: (branch: string) => void;
  onOpenCreatePRModal?: (sourceBranch?: string) => void;
}

interface CommitFileItem {
  path: string;
  status: string; // 'M' | 'A' | 'D' | 'R'
  additions: number;
  deletions: number;
}

function formatRelativeTime(timestampSeconds: number): string {
  if (!timestampSeconds) return '';
  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestampSeconds;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  if (diff < 86400 * 365) return `${Math.floor(diff / (86400 * 30))}mo ago`;
  return `${Math.floor(diff / (86400 * 365))}y ago`;
}

function getInitials(name: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    '#cba6f7', // purple
    '#89b4fa', // blue
    '#a6e3a1', // green
    '#f9e2af', // yellow
    '#fab387', // peach
    '#f38ba8', // red
    '#94e2d5', // teal
    '#eba0ac', // maroon
  ];
  return colors[Math.abs(hash) % colors.length];
}

export const BranchLogsModal: React.FC<BranchLogsModalProps> = ({
  isOpen,
  onClose,
  branchName,
  isRemote = false,
  repoPath,
  currentBranch,
  onCheckoutBranch,
  onOpenCreatePRModal,
}) => {
  const [commits, setCommits] = useState<CommitInfo[]>([]);
  const [isLoadingCommits, setIsLoadingCommits] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommitSha, setSelectedCommitSha] = useState<string | null>(null);

  // Selected commit detailed data
  const [fullCommitBody, setFullCommitBody] = useState<string>('');
  const [changedFiles, setChangedFiles] = useState<CommitFileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [fileFilterQuery, setFileFilterQuery] = useState('');
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [filePatch, setFilePatch] = useState<string>('');
  const [isLoadingDiff, setIsLoadingDiff] = useState(false);

  // Copy feedbacks
  const [copiedSha, setCopiedSha] = useState(false);
  const [copiedBranch, setCopiedBranch] = useState(false);

  const isCurrentBranch = !isRemote && currentBranch === branchName;

  // 1. Fetch commits on this branch
  const fetchBranchCommits = useCallback(async () => {
    if (!branchName || !repoPath) return;
    setIsLoadingCommits(true);
    try {
      const res = await invoke<GitCliResult>('run_git_cli_cmd', {
        repoPath,
        args: [
          'log',
          '-n',
          '300',
          '--format=%H|%h|%an|%ae|%at|%s|%P',
          branchName,
        ],
      });

      if (res.exit_code === 0 && res.stdout.trim()) {
        const parsed: CommitInfo[] = res.stdout
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            const parts = line.split('|');
            const parents = parts[6] ? parts[6].trim().split(' ') : [];
            return {
              id: parts[0] || '',
              short_id: parts[1] || parts[0]?.slice(0, 7) || '',
              author: parts[2] || '',
              email: parts[3] || '',
              timestamp: parseInt(parts[4] || '0', 10),
              message: parts[5] || '',
              parents,
              branches: [],
            };
          });
        setCommits(parsed);
        if (parsed.length > 0) {
          setSelectedCommitSha(parsed[0].id);
        } else {
          setSelectedCommitSha(null);
        }
      } else {
        setCommits([]);
        setSelectedCommitSha(null);
      }
    } catch (err) {
      console.error('Failed to fetch branch logs:', err);
      setCommits([]);
      setSelectedCommitSha(null);
    } finally {
      setIsLoadingCommits(false);
    }
  }, [branchName, repoPath]);

  useEffect(() => {
    if (isOpen) {
      fetchBranchCommits();
      setSearchQuery('');
      setFileFilterQuery('');
    }
  }, [isOpen, fetchBranchCommits]);

  // Handle escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // 2. Fetch commit details (full message, changed files & numstat)
  useEffect(() => {
    if (!selectedCommitSha || !repoPath) {
      setFullCommitBody('');
      setChangedFiles([]);
      setSelectedFilePath(null);
      setFilePatch('');
      return;
    }

    let isMounted = true;
    setIsLoadingFiles(true);

    const loadCommitDetails = async () => {
      try {
        // Fetch full commit body
        const bodyRes = await invoke<GitCliResult>('run_git_cli_cmd', {
          repoPath,
          args: ['log', '-1', '--format=%B', selectedCommitSha],
        });
        if (isMounted && bodyRes.exit_code === 0) {
          setFullCommitBody(bodyRes.stdout.trim());
        }

        // Fetch changed files with status
        const statusRes = await invoke<GitCliResult>('run_git_cli_cmd', {
          repoPath,
          args: ['diff-tree', '--root', '--no-commit-id', '--name-status', '-r', selectedCommitSha],
        });

        // Fetch numstat (additions / deletions)
        const numstatRes = await invoke<GitCliResult>('run_git_cli_cmd', {
          repoPath,
          args: ['diff-tree', '--root', '--no-commit-id', '--numstat', '-r', selectedCommitSha],
        });

        if (!isMounted) return;

        const numstatMap = new Map<string, { additions: number; deletions: number }>();
        if (numstatRes.exit_code === 0 && numstatRes.stdout.trim()) {
          numstatRes.stdout.split('\n').filter(Boolean).forEach((line) => {
            const [add, del, path] = line.split('\t');
            if (path) {
              numstatMap.set(path, {
                additions: parseInt(add, 10) || 0,
                deletions: parseInt(del, 10) || 0,
              });
            }
          });
        }

        const files: CommitFileItem[] = [];
        if (statusRes.exit_code === 0 && statusRes.stdout.trim()) {
          statusRes.stdout.split('\n').filter(Boolean).forEach((line) => {
            const parts = line.split(/\t+/);
            const status = parts[0]?.charAt(0) || 'M';
            const path = parts[parts.length - 1];
            if (path) {
              const stat = numstatMap.get(path) || { additions: 0, deletions: 0 };
              files.push({
                path,
                status,
                additions: stat.additions,
                deletions: stat.deletions,
              });
            }
          });
        }

        setChangedFiles(files);
        if (files.length > 0) {
          setSelectedFilePath(files[0].path);
        } else {
          setSelectedFilePath(null);
        }
      } catch (err) {
        console.error('Error loading commit details:', err);
      } finally {
        if (isMounted) setIsLoadingFiles(false);
      }
    };

    loadCommitDetails();

    return () => {
      isMounted = false;
    };
  }, [selectedCommitSha, repoPath]);

  // 3. Fetch patch for selected file
  useEffect(() => {
    if (!selectedCommitSha || !selectedFilePath || !repoPath) {
      setFilePatch('');
      return;
    }

    let isMounted = true;
    setIsLoadingDiff(true);

    const loadDiff = async () => {
      try {
        const diffRes = await invoke<GitCliResult>('run_git_cli_cmd', {
          repoPath,
          args: ['show', '--format=', selectedCommitSha, '--', selectedFilePath],
        });

        if (isMounted && diffRes.exit_code === 0) {
          setFilePatch(diffRes.stdout);
        } else if (isMounted) {
          setFilePatch('');
        }
      } catch (err) {
        console.error('Error loading file diff:', err);
        if (isMounted) setFilePatch('');
      } finally {
        if (isMounted) setIsLoadingDiff(false);
      }
    };

    loadDiff();

    return () => {
      isMounted = false;
    };
  }, [selectedCommitSha, selectedFilePath, repoPath]);

  // Filtered commits list
  const filteredCommits = useMemo(() => {
    if (!searchQuery.trim()) return commits;
    const q = searchQuery.toLowerCase();
    return commits.filter(
      (c) =>
        c.message.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.short_id.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [commits, searchQuery]);

  // Selected commit info object
  const selectedCommit = useMemo(() => {
    return commits.find((c) => c.id === selectedCommitSha) || null;
  }, [commits, selectedCommitSha]);

  // Filtered changed files
  const filteredFiles = useMemo(() => {
    if (!fileFilterQuery.trim()) return changedFiles;
    const q = fileFilterQuery.toLowerCase();
    return changedFiles.filter((f) => f.path.toLowerCase().includes(q));
  }, [changedFiles, fileFilterQuery]);

  // Constructed PullRequestFileChange for PRDiffViewer
  const selectedDiffFileChange = useMemo<PullRequestFileChange | null>(() => {
    if (!selectedFilePath) return null;
    const match = changedFiles.find((f) => f.path === selectedFilePath);
    return {
      filename: selectedFilePath,
      status: match ? match.status : 'M',
      additions: match ? match.additions : 0,
      deletions: match ? match.deletions : 0,
      changes: match ? match.additions + match.deletions : 0,
      patch: filePatch,
    };
  }, [selectedFilePath, changedFiles, filePatch]);

  const handleCopySha = (sha: string) => {
    navigator.clipboard.writeText(sha);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  const handleCopyBranch = () => {
    navigator.clipboard.writeText(branchName);
    setCopiedBranch(true);
    setTimeout(() => setCopiedBranch(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="dialog-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dialog-content branch-logs-modal" role="dialog" aria-modal="true">
        {/* COMPACT MODAL HEADER */}
        <div className="branch-logs-header">
          <div className="branch-logs-header-left">
            <div className={`branch-logs-header-icon ${isRemote ? 'remote' : ''}`}>
              {isRemote ? <Globe size={16} /> : <GitBranch size={16} />}
            </div>
            <div className="branch-logs-title-wrap">
              <span className="branch-logs-branch-name">{branchName}</span>
              {isCurrentBranch && <span className="branch-logs-pill current">CURRENT</span>}
              {isRemote && <span className="branch-logs-pill remote">REMOTE</span>}
              <span className="branch-logs-commit-count-pill">
                {commits.length} commit{commits.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                className="branch-logs-copy-btn"
                onClick={handleCopyBranch}
                title="Copy branch name"
              >
                {copiedBranch ? <Check size={12} style={{ color: 'var(--color-staged)' }} /> : <Copy size={12} />}
              </button>
            </div>
          </div>

          <div className="branch-logs-header-actions">
            {!isRemote && !isCurrentBranch && onCheckoutBranch && (
              <button
                type="button"
                className="branch-logs-action-btn checkout"
                onClick={() => {
                  onCheckoutBranch(branchName);
                  onClose();
                }}
                title={`Switch working copy to '${branchName}'`}
              >
                <GitBranch size={13} />
                <span>Checkout Branch</span>
              </button>
            )}

            {onOpenCreatePRModal && (
              <button
                type="button"
                className="branch-logs-action-btn pr"
                onClick={() => {
                  onClose();
                  onOpenCreatePRModal(branchName);
                }}
                title={`Open Pull Request dialog for '${branchName}'`}
              >
                <GitPullRequest size={13} />
                <span>Create PR</span>
              </button>
            )}

            <button
              type="button"
              className="branch-logs-icon-btn"
              onClick={fetchBranchCommits}
              disabled={isLoadingCommits}
              title="Refresh commits"
            >
              <RefreshCw size={13} className={isLoadingCommits ? 'spin-icon' : ''} />
            </button>

            <button
              type="button"
              className="dialog-close-btn"
              onClick={onClose}
              title="Close modal (Esc)"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* THREE-COLUMN STUDIO LAYOUT */}
        <div className="branch-logs-body">
          {/* COLUMN 1: COMMITS TIMELINE */}
          <div className="branch-logs-pane branch-logs-commits-pane">
            <div className="branch-logs-pane-header">
              <div className="branch-logs-pane-title">
                <GitCommit size={13} style={{ color: 'var(--accent-purple-bright)' }} />
                <span>Commits</span>
                <span className="branch-logs-badge-mini">{filteredCommits.length}</span>
              </div>
              <div className="branch-logs-search-box">
                <Search size={11} className="branch-logs-search-icon" />
                <input
                  type="text"
                  className="branch-logs-search-input"
                  placeholder="Filter commits..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="branch-logs-clear-btn"
                    onClick={() => setSearchQuery('')}
                    title="Clear filter"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>

            <div className="branch-logs-commits-list">
              {isLoadingCommits ? (
                <div className="branch-logs-loading-state">
                  <RefreshCw size={20} className="spin-icon" style={{ opacity: 0.6 }} />
                  <span>Loading commits...</span>
                </div>
              ) : filteredCommits.length === 0 ? (
                <div className="branch-logs-empty-notice">
                  <GitCommit size={24} style={{ opacity: 0.3 }} />
                  <span>
                    {searchQuery ? `No commits match "${searchQuery}"` : 'No commits on branch'}
                  </span>
                </div>
              ) : (
                filteredCommits.map((c) => {
                  const isSelected = c.id === selectedCommitSha;
                  const avatarColor = getAvatarColor(c.author);
                  const initials = getInitials(c.author);

                  return (
                    <div
                      key={c.id}
                      className={`branch-logs-commit-item ${isSelected ? 'active' : ''}`}
                      onClick={() => setSelectedCommitSha(c.id)}
                    >
                      <div className="branch-logs-commit-track">
                        <div
                          className="branch-logs-avatar-micro"
                          style={{
                            backgroundColor: `${avatarColor}24`,
                            color: avatarColor,
                            borderColor: isSelected ? 'var(--accent-purple-bright)' : 'rgba(255, 255, 255, 0.1)',
                          }}
                          title={c.author}
                        >
                          {initials}
                        </div>
                      </div>

                      <div className="branch-logs-commit-info">
                        <div className="branch-logs-commit-subject" title={c.message}>
                          {c.message}
                        </div>
                        <div className="branch-logs-commit-subrow">
                          <span className="branch-logs-commit-author" title={c.author}>
                            {c.author}
                          </span>
                          <span className="branch-logs-bullet">•</span>
                          <span
                            className="branch-logs-commit-time"
                            title={new Date(c.timestamp * 1000).toLocaleString()}
                          >
                            {formatRelativeTime(c.timestamp)}
                          </span>
                          <span className="branch-logs-commit-sha">{c.short_id}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* COLUMN 2: COMMIT DETAILS & CHANGED FILES */}
          <div className="branch-logs-pane branch-logs-files-pane">
            {!selectedCommit ? (
              <div className="branch-logs-empty-notice">
                <FileCode size={24} style={{ opacity: 0.3 }} />
                <span>Select a commit to view files</span>
              </div>
            ) : (
              <>
                {/* Commit Overview Card */}
                <div className="branch-logs-commit-card-box">
                  <div className="branch-logs-commit-card-title-row">
                    <span className="branch-logs-commit-card-title">
                      {selectedCommit.message}
                    </span>
                    <div className="branch-logs-sha-pill-wrap">
                      <span className="branch-logs-sha-pill-text" title={selectedCommit.id}>
                        {selectedCommit.short_id}
                      </span>
                      <button
                        type="button"
                        className="branch-logs-copy-btn"
                        onClick={() => handleCopySha(selectedCommit.id)}
                        title="Copy full commit SHA"
                      >
                        {copiedSha ? (
                          <Check size={11} style={{ color: 'var(--color-staged)' }} />
                        ) : (
                          <Copy size={11} />
                        )}
                      </button>
                    </div>
                  </div>

                  {fullCommitBody && fullCommitBody !== selectedCommit.message && (
                    <div className="branch-logs-commit-body-text">
                      {fullCommitBody.replace(selectedCommit.message, '').trim()}
                    </div>
                  )}

                  <div className="branch-logs-commit-author-row">
                    <div className="branch-logs-author-meta-item">
                      <User size={12} style={{ opacity: 0.6 }} />
                      <span style={{ fontWeight: 500, color: 'var(--color-text-bright)' }}>
                        {selectedCommit.author}
                      </span>
                    </div>
                    <div className="branch-logs-author-meta-item">
                      <Calendar size={12} style={{ opacity: 0.6 }} />
                      <span title={new Date(selectedCommit.timestamp * 1000).toLocaleString()}>
                        {new Date(selectedCommit.timestamp * 1000).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Changed Files Header */}
                <div className="branch-logs-pane-header branch-logs-files-sub-header">
                  <div className="branch-logs-pane-title">
                    <FileCode size={13} style={{ color: 'var(--accent-purple-bright)' }} />
                    <span>Changed Files</span>
                    <span className="branch-logs-badge-mini">{changedFiles.length}</span>
                  </div>
                  {changedFiles.length > 3 && (
                    <div className="branch-logs-search-box compact">
                      <Search size={10} className="branch-logs-search-icon" />
                      <input
                        type="text"
                        className="branch-logs-search-input"
                        placeholder="Filter files..."
                        value={fileFilterQuery}
                        onChange={(e) => setFileFilterQuery(e.target.value)}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck="false"
                      />
                      {fileFilterQuery && (
                        <button
                          type="button"
                          className="branch-logs-clear-btn"
                          onClick={() => setFileFilterQuery('')}
                          title="Clear filter"
                        >
                          <X size={10} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Changed Files Vertical List */}
                <div className="branch-logs-files-list">
                  {isLoadingFiles ? (
                    <div className="branch-logs-loading-state">
                      <RefreshCw size={16} className="spin-icon" style={{ opacity: 0.6 }} />
                      <span>Loading changed files...</span>
                    </div>
                  ) : filteredFiles.length === 0 ? (
                    <div className="branch-logs-empty-notice">
                      <span>No files changed in this commit</span>
                    </div>
                  ) : (
                    filteredFiles.map((f) => {
                      const isSelected = f.path === selectedFilePath;
                      const parts = f.path.split('/');
                      const fileName = parts.pop() || f.path;
                      const dirName = parts.join('/');

                      return (
                        <div
                          key={f.path}
                          className={`branch-logs-file-row ${isSelected ? 'active' : ''}`}
                          onClick={() => setSelectedFilePath(f.path)}
                        >
                          <span
                            className={`branch-logs-status-pill ${
                              f.status === 'A'
                                ? 'added'
                                : f.status === 'D'
                                ? 'deleted'
                                : f.status === 'R'
                                ? 'renamed'
                                : 'modified'
                            }`}
                          >
                            {f.status}
                          </span>

                          <div className="branch-logs-file-text-col">
                            <span className="branch-logs-file-basename" title={f.path}>
                              {fileName}
                            </span>
                            {dirName && (
                              <span className="branch-logs-file-dir" title={dirName}>
                                {dirName}
                              </span>
                            )}
                          </div>

                          <div className="branch-logs-file-stat-col">
                            {f.additions > 0 && <span className="stat-add">+{f.additions}</span>}
                            {f.deletions > 0 && <span className="stat-del">-{f.deletions}</span>}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          {/* COLUMN 3: DIFF VIEWER (FULL HEIGHT) */}
          <div className="branch-logs-pane branch-logs-diff-pane">
            {isLoadingDiff ? (
              <div className="branch-logs-diff-placeholder">
                <RefreshCw size={24} className="spin-icon" style={{ opacity: 0.6 }} />
                <span>Loading file diff...</span>
              </div>
            ) : selectedDiffFileChange ? (
              <PRDiffViewer file={selectedDiffFileChange} />
            ) : (
              <div className="branch-logs-diff-placeholder">
                <FileCode size={36} style={{ opacity: 0.25, color: 'var(--accent-purple-bright)' }} />
                <span style={{ fontWeight: 600, color: 'var(--color-text-bright)' }}>
                  No file selected
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    color: 'var(--color-text-muted)',
                    maxWidth: '280px',
                    textAlign: 'center',
                    lineHeight: 1.5,
                  }}
                >
                  Select a file from the changed files list in the middle column to inspect its diff.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BranchLogsModal;
