import React, { useState, useRef, useEffect } from 'react';
import { Archive, X, Eye, FileCode, RefreshCw, FolderSync, Trash2, RefreshCcw, FolderPlus, GitMerge, GitCommit, Globe, ChevronDown, GitBranch, Check, Search, ArrowUpCircle, ArrowDown, Settings, RotateCcw, Edit3, Tag, Lock } from 'lucide-react';
import type { GitHubRepo, DialogType, StashEntry, CommitInfo, GitFileStatus } from '../../types/git';
import { invoke } from '@tauri-apps/api/core';

interface DialogsProps {
  dialogType: DialogType;
  setDialogType: (type: DialogType) => void;
  targetCommitForBranch?: CommitInfo | null;
  setTargetCommitForBranch?: (commit: CommitInfo | null) => void;
  targetCommitForPush?: CommitInfo | null;
  setTargetCommitForPush?: (commit: CommitInfo | null) => void;
  targetCommitForAction?: CommitInfo | null;
  setTargetCommitForAction?: (commit: CommitInfo | null) => void;
  handleExecuteRevertCommit?: (commit: CommitInfo) => Promise<void>;
  handleExecuteRemoveCommit?: (commit: CommitInfo, mode: 'soft' | 'mixed' | 'hard' | 'drop') => Promise<void>;
  handleExecuteAmendCommit?: (title: string, desc: string) => Promise<void>;
  handleExecuteCreateTag?: (tagName: string, tagMessage: string, commitSha: string) => Promise<void>;
  isExecutingCommitAction?: boolean;
  stagedFiles?: GitFileStatus[];
  isPushingCommit?: boolean;
  handleExecutePushCommit?: (commitSha: string, targetBranch: string, remote: string) => Promise<void>;
  commits?: CommitInfo[];
  checkoutNewBranch?: boolean;
  setCheckoutNewBranch?: (val: boolean) => void;
  selectedStashIndex: number | null;
  stashes: StashEntry[];
  stashFiles: { path: string; status: string }[];
  checkedStashFiles: Set<string>;
  setCheckedStashFiles: (val: Set<string>) => void;
  selectedStashFile: string | null;
  fetchStashFileDiff: (index: number, path: string) => void;
  stashFileDiff: string | null;
  stashDiffLoading: boolean;
  applyStash: (index: number) => void;
  popStash: (index: number) => void;
  restoreSelectedStashFiles: () => void;
  dropStash: (index: number) => void;
  setSelectedStashIndex: (val: number | null) => void;
  pendingDeleteBranch: string | null;
  setPendingDeleteBranch: (val: string | null) => void;
  executeDeleteBranch: (force: boolean) => void;
  currentBranch: string;
  pendingCheckoutBranch: string | null;
  setPendingCheckoutBranch: (val: string | null) => void;
  setPendingCheckoutArgs?: (val: string[] | null) => void;
  handleCheckoutBringChanges: () => void;
  handleCheckoutStashChanges: () => void;
  pendingWorkspacePath: string;
  setPendingWorkspacePath: (val: string) => void;
  handleInitializeGitWorkspace: () => void;
  handleCloneOptionWorkspace: () => void;
  workspaces: string[];
  setWorkspaces: (val: string[]) => void;
  setRepoPath: (val: string) => void;
  refreshRepository: (path?: string) => Promise<void>;
  dialogInput: string;
  setDialogInput: (val: string) => void;
  dialogInput2: string;
  setDialogInput2: (val: string) => void;
  handleWorkspaceAddSubmit: () => void;
  loginGitHubOAuth: () => void;
  handlePATLogin: () => void;
  githubRepos: GitHubRepo[];
  isCloningRepo?: boolean;
  handleCloneRepo: () => void;
  handleCreatePR: () => void;
  handleDialogSubmit: () => void;
  mergeRebaseMode: 'merge' | 'rebase';
  setMergeRebaseMode: (val: 'merge' | 'rebase') => void;
  allBranches: any[];
  targetMergeBranch: string;
  setTargetMergeBranch: (val: string) => void;
  branchList: string[];
  remoteBranches: string[];
  handleExecuteMergeOrRebase: () => void;
  handleSetRemoteUrl: () => void;
  stashNameInput: string;
  setStashNameInput: (val: string) => void;
  pushStash: (msg?: string) => void;
  behindCount?: number;
  upstreamBranchName?: string | null;
  handleGitPull?: (mode?: 'merge' | 'rebase') => Promise<void>;
  isPullingRemote?: boolean;
  onOpenSettings?: () => void;
  pendingDiscardFiles?: string[] | null;
  setPendingDiscardFiles?: (files: string[] | null) => void;
  handleExecuteDiscardChanges?: () => void;
}

const Dialogs: React.FC<DialogsProps> = ({
  dialogType,
  setDialogType,
  targetCommitForBranch = null,
  setTargetCommitForBranch,
  targetCommitForPush = null,
  setTargetCommitForPush,
  targetCommitForAction = null,
  setTargetCommitForAction,
  handleExecuteRevertCommit,
  handleExecuteRemoveCommit,
  handleExecuteAmendCommit,
  handleExecuteCreateTag,
  isExecutingCommitAction = false,
  stagedFiles = [],
  isPushingCommit = false,
  handleExecutePushCommit,
  commits = [],
  checkoutNewBranch = true,
  setCheckoutNewBranch,
  selectedStashIndex,
  stashes,
  stashFiles,
  checkedStashFiles,
  setCheckedStashFiles,
  selectedStashFile,
  fetchStashFileDiff,
  stashFileDiff,
  stashDiffLoading,
  applyStash,
  popStash,
  restoreSelectedStashFiles,
  dropStash,
  setSelectedStashIndex,
  pendingDeleteBranch,
  setPendingDeleteBranch,
  executeDeleteBranch,
  currentBranch,
  pendingCheckoutBranch,
  setPendingCheckoutBranch,
  setPendingCheckoutArgs,
  handleCheckoutBringChanges,
  handleCheckoutStashChanges,
  pendingWorkspacePath,
  setPendingWorkspacePath,
  handleInitializeGitWorkspace,
  handleCloneOptionWorkspace,
  workspaces,
  setWorkspaces,
  setRepoPath,
  refreshRepository,
  dialogInput,
  setDialogInput,
  dialogInput2,
  setDialogInput2,
  handleWorkspaceAddSubmit,
  loginGitHubOAuth,
  handlePATLogin,
  githubRepos,
  isCloningRepo = false,
  handleCloneRepo,
  handleCreatePR,
  handleDialogSubmit,
  mergeRebaseMode,
  setMergeRebaseMode,
  allBranches: _allBranches,
  targetMergeBranch,
  setTargetMergeBranch,
  branchList,
  remoteBranches,
  handleExecuteMergeOrRebase,
  handleSetRemoteUrl,
  stashNameInput,
  setStashNameInput,
  pushStash,
  behindCount = 0,
  upstreamBranchName = null,
  handleGitPull,
  isPullingRemote = false,
  onOpenSettings,
  pendingDiscardFiles = null,
  setPendingDiscardFiles,
  handleExecuteDiscardChanges
}) => {
  const [rememberPullChoice, setRememberPullChoice] = useState(false);
  const [isRestoreDropdownOpen, setIsRestoreDropdownOpen] = useState(false);
  const [isTargetBranchDropdownOpen, setIsTargetBranchDropdownOpen] = useState(false);
  const [targetBranchSearch, setTargetBranchSearch] = useState('');
  const [pushTargetBranch, setPushTargetBranch] = useState(currentBranch || '');
  const [removeCommitMode, setRemoveCommitMode] = useState<'amend' | 'mixed' | 'soft' | 'hard' | 'drop'>('mixed');
  const [amendTitle, setAmendTitle] = useState('');
  const [amendDesc, setAmendDesc] = useState('');
  const [tagNameInput, setTagNameInput] = useState('');
  const [tagMessageInput, setTagMessageInput] = useState('');
  const targetBranchDropdownRef = useRef<HTMLDivElement>(null);
  const branchSearchInputRef = useRef<HTMLInputElement>(null);
  const restoreDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dialogType === "create-tag") {
      setTagNameInput('');
      setTagMessageInput('');
    }
  }, [dialogType]);

  useEffect(() => {
    if ((dialogType === "amend-commit" || dialogType === "remove-commit-confirm") && targetCommitForAction) {
      const rawMsg = targetCommitForAction.message || "";
      const lines = rawMsg.split("\n");
      const title = lines[0] || "";
      const desc = lines.slice(1).join("\n").replace(/^\n+/, "");
      setAmendTitle(title);
      setAmendDesc(desc);
    }
  }, [dialogType, targetCommitForAction]);

  useEffect(() => {
    if (dialogType === "remove-commit-confirm") {
      const isHead = Boolean(
        targetCommitForAction && (
          (commits && commits.length > 0 && commits[0].id === targetCommitForAction.id) ||
          targetCommitForAction.branches?.some(b => b === currentBranch || b.endsWith(`/${currentBranch}`))
        )
      );
      setRemoveCommitMode(isHead ? 'mixed' : 'drop');
    }
  }, [dialogType, targetCommitForAction, commits, currentBranch]);

  useEffect(() => {
    if (!isRestoreDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        restoreDropdownRef.current &&
        !restoreDropdownRef.current.contains(e.target as Node)
      ) {
        setIsRestoreDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isRestoreDropdownOpen]);

  useEffect(() => {
    setIsRestoreDropdownOpen(false);
  }, [dialogType]);

  useEffect(() => {
    if (targetCommitForPush) {
      const localWithCommit = targetCommitForPush.branches.filter(b => !b.includes("/") && !b.startsWith("tag:") && !b.startsWith("stash"));
      if (localWithCommit.includes(currentBranch)) {
        setPushTargetBranch(currentBranch);
      } else if (localWithCommit.length > 0) {
        setPushTargetBranch(localWithCommit[0]);
      } else {
        setPushTargetBranch(currentBranch);
      }
    } else {
      setPushTargetBranch(currentBranch);
    }
  }, [targetCommitForPush, currentBranch]);

  useEffect(() => {
    if (!isTargetBranchDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        targetBranchDropdownRef.current &&
        !targetBranchDropdownRef.current.contains(e.target as Node)
      ) {
        setIsTargetBranchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isTargetBranchDropdownOpen]);

  useEffect(() => {
    if (isTargetBranchDropdownOpen) {
      const timer = setTimeout(() => {
        branchSearchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setTargetBranchSearch('');
    }
  }, [isTargetBranchDropdownOpen]);

  useEffect(() => {
    setIsTargetBranchDropdownOpen(false);
    setTargetBranchSearch('');
  }, [dialogType]);

  // Clone Repo Custom Selector Dropdown state
  const [isCloneRepoDropdownOpen, setIsCloneRepoDropdownOpen] = useState(false);
  const [cloneRepoSearchQuery, setCloneRepoSearchQuery] = useState('');
  const cloneRepoDropdownRef = useRef<HTMLDivElement>(null);
  const cloneRepoSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isCloneRepoDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        cloneRepoDropdownRef.current &&
        !cloneRepoDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCloneRepoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCloneRepoDropdownOpen]);

  useEffect(() => {
    if (isCloneRepoDropdownOpen) {
      const timer = setTimeout(() => {
        cloneRepoSearchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setCloneRepoSearchQuery('');
    }
  }, [isCloneRepoDropdownOpen]);

  useEffect(() => {
    setIsCloneRepoDropdownOpen(false);
    setCloneRepoSearchQuery('');
  }, [dialogType]);

  // Set Remote URL Custom Selector Dropdown state
  const [isRemoteRepoDropdownOpen, setIsRemoteRepoDropdownOpen] = useState(false);
  const [remoteRepoSearchQuery, setRemoteRepoSearchQuery] = useState('');
  const remoteRepoDropdownRef = useRef<HTMLDivElement>(null);
  const remoteRepoSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isRemoteRepoDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        remoteRepoDropdownRef.current &&
        !remoteRepoDropdownRef.current.contains(e.target as Node)
      ) {
        setIsRemoteRepoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isRemoteRepoDropdownOpen]);

  useEffect(() => {
    if (isRemoteRepoDropdownOpen) {
      const timer = setTimeout(() => {
        remoteRepoSearchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setRemoteRepoSearchQuery('');
    }
  }, [isRemoteRepoDropdownOpen]);

  useEffect(() => {
    setIsRemoteRepoDropdownOpen(false);
    setRemoteRepoSearchQuery('');
  }, [dialogType]);

  if (!dialogType) return null;

  return (
    <div className="dialog-overlay">
      <div className={`dialog-content${dialogType === "stash-inspector" ? " dialog-content--wide dialog-content--stash-inspector" : ""}${dialogType === "merge-rebase" || dialogType === "clone" || dialogType === "set-remote" || dialogType === "publish" ? " dialog-content--visible-overflow" : ""}`}>
        <div className="dialog-title">
          <span>
            {dialogType === "branch" && (targetCommitForBranch ? "Create Branch from Commit" : "Create Branch")}
            {dialogType === "checkout" && "Checkout Branch"}
            {dialogType === "clone" && "Clone Remote Repository"}
            {(dialogType === "publish" || dialogType === "set-remote") && "Set Remote Repository URL"}
            {dialogType === "pr-create" && "Create GitHub Pull Request"}
            {dialogType === "login" && "Connect GitHub Account"}
            {dialogType === "workspace-add" && "Add Workspace Project"}
            {dialogType === "git-init-confirm" && "Initialize Git Repository?"}
            {dialogType === "delete-branch-confirm" && "Delete Branch?"}
            {dialogType === "git-delete-force-confirm" && "Force Delete Branch?"}
            {dialogType === "discard-changes-confirm" && "Discard Unstaged Changes?"}
            {dialogType === "revert-commit-confirm" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <RotateCcw size={16} style={{ color: "var(--accent-purple-bright)" }} />
                <span>Revert Commit</span>
              </span>
            )}
            {dialogType === "remove-commit-confirm" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {targetCommitForAction && (
                  (commits && commits.length > 0 && commits[0].id === targetCommitForAction.id) ||
                  targetCommitForAction.branches?.some(b => b === currentBranch || b.endsWith(`/${currentBranch}`))
                ) ? (
                  <>
                    <RotateCcw size={16} style={{ color: "var(--accent-purple-bright)" }} />
                    <span>Undo or Amend Commit</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} style={{ color: "var(--color-conflict)" }} />
                    <span>Remove Commit</span>
                  </>
                )}
              </span>
            )}
            {dialogType === "amend-commit" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Edit3 size={16} style={{ color: "var(--accent-purple-bright)" }} />
                <span>Amend Latest Commit</span>
              </span>
            )}
            {dialogType === "create-tag" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Tag size={16} style={{ color: "var(--color-untracked)" }} />
                <span>Create Tag on Commit</span>
              </span>
            )}
            {dialogType === "checkout-conflict" && "Uncommitted Changes"}
            {dialogType === "stash-name" && "Save Stash"}
            {dialogType === "merge-rebase" && "Merge / Rebase Branch"}
            {dialogType === "pull-strategy" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ArrowDown size={16} style={{ color: "var(--accent-purple-bright)" }} />
                <span>Integrate Remote Changes</span>
              </span>
            )}
            {dialogType === "push-commit" && (
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ArrowUpCircle size={16} style={{ color: "var(--accent-purple-bright)" }} />
                <span>Push up to Selected Commit</span>
              </span>
            )}
            {dialogType === "stash-inspector" && (() => {
              const currentStash = stashes.find(s => s.originalIndex === selectedStashIndex);
              return (
                <div className="stash-header-badge-container">
                  <span className="stash-header-main-title">
                    <Archive size={16} className="stash-header-icon" />
                    <span>Stash Inspector</span>
                  </span>
                  {selectedStashIndex !== null && (
                    <div className="stash-header-tag" title={currentStash?.displayTitle || `stash@{${selectedStashIndex}}`}>
                      <span className="stash-header-tag-ref">stash@{`{${selectedStashIndex}}`}</span>
                      {currentStash?.displayTitle && currentStash.displayTitle !== `stash@{${selectedStashIndex}}` && (
                        <>
                          <span className="stash-header-tag-dot">•</span>
                          <span className="stash-header-tag-title">
                            {currentStash.displayTitle}
                          </span>
                        </>
                      )}
                      {currentStash?.branchName && (
                        <span className="stash-header-branch-pill">
                          {currentStash.branchName}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </span>
          <button 
            className="dialog-close-btn"
            onClick={() => {
              setDialogType(null);
              setDialogInput("");
              setDialogInput2("");
              if (setTargetCommitForBranch) setTargetCommitForBranch(null);
              if (setTargetCommitForPush) setTargetCommitForPush(null);
              if (setPendingCheckoutBranch) setPendingCheckoutBranch(null);
              if (setPendingCheckoutArgs) setPendingCheckoutArgs(null);
            }}
            title="Close"
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        {/* STASH NAME DIALOG */}
        {dialogType === "stash-name" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Give this stash a memorable name so you can find it later.</span>
            <input
              className="dialog-input"
              value={stashNameInput}
              onChange={e => setStashNameInput(e.target.value)}
              placeholder="e.g. WIP: header redesign"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              onKeyDown={e => {
                if (e.key === "Enter") {
                  pushStash(stashNameInput || undefined);
                  setDialogType(null);
                }
              }}
            />
            <div className="dialog-actions">
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button
                className="dialog-button"
                onClick={() => {
                  pushStash(stashNameInput || undefined);
                  setDialogType(null);
                }}
              >
                Save Stash
              </button>
            </div>
          </div>
        )}

        {/* STASH INSPECTOR DIALOG */}
        {dialogType === "stash-inspector" && selectedStashIndex !== null && (
          <div className="stash-inspector-container">
            <div className="stash-inspector-split">
              {/* Left: file list */}
              <div className="stash-file-sidebar">
                <div className="stash-sidebar-header">
                  <div className="stash-sidebar-title-group">
                    <span className="stash-sidebar-title">Changed Files</span>
                    <span className="stash-sidebar-count-badge">{stashFiles.length}</span>
                  </div>
                  {stashFiles.length > 0 && (
                    <button 
                      type="button" 
                      className="stash-select-all-btn"
                      onClick={() => {
                        if (checkedStashFiles.size === stashFiles.length) {
                          setCheckedStashFiles(new Set());
                        } else {
                          setCheckedStashFiles(new Set(stashFiles.map(f => f.path)));
                        }
                      }}
                    >
                      {checkedStashFiles.size === stashFiles.length ? "Deselect All" : "Select All"}
                    </button>
                  )}
                </div>
                <div className="stash-file-list">
                  {stashFiles.length === 0 && (
                    <div className="stash-empty-files">
                      <RefreshCw size={16} className="spin-loader" />
                      <span>Loading stashed files…</span>
                    </div>
                  )}
                  {stashFiles.map(f => {
                    const parts = f.path.split("/");
                    const name = parts.pop();
                    const dir = parts.join("/");
                    const isChecked = checkedStashFiles.has(f.path);
                    const isSelected = selectedStashFile === f.path;

                    return (
                      <div
                        key={f.path}
                        className={`stash-file-item ${isSelected ? "active" : ""} ${isChecked ? "checked" : ""}`}
                        onClick={() => fetchStashFileDiff(selectedStashIndex, f.path)}
                      >
                        <div className="stash-checkbox-wrapper" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className="stash-item-checkbox"
                            checked={isChecked}
                            onChange={e => {
                              const next = new Set(checkedStashFiles);
                              e.target.checked ? next.add(f.path) : next.delete(f.path);
                              setCheckedStashFiles(next);
                            }}
                          />
                        </div>
                        
                        <div className="stash-file-details">
                          <span className="stash-file-name" title={f.path}>{name}</span>
                          {dir && <span className="stash-file-path" title={dir}>{dir}</span>}
                        </div>

                        <span className={`stash-status-pill ${f.status === "A" ? "added" : f.status === "D" ? "deleted" : "modified"}`}>
                          {f.status === "A" ? "ADD" : f.status === "D" ? "DEL" : "MOD"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: diff view */}
              <div className="stash-diff-pane">
                <div className="stash-diff-header">
                  {selectedStashFile ? (
                    <>
                      <div className="stash-diff-header-info">
                        <FileCode size={15} className="stash-diff-file-icon" />
                        <span className="stash-diff-filepath" title={selectedStashFile}>{selectedStashFile}</span>
                        <span className={`stash-status-pill ${stashFiles.find(f => f.path === selectedStashFile)?.status === "A" ? "added" : stashFiles.find(f => f.path === selectedStashFile)?.status === "D" ? "deleted" : "modified"}`}>
                          {stashFiles.find(f => f.path === selectedStashFile)?.status === "A" ? "ADDED" : stashFiles.find(f => f.path === selectedStashFile)?.status === "D" ? "DELETED" : "MODIFIED"}
                        </span>
                      </div>
                      {stashFileDiff && !stashFileDiff.includes("Binary files") && stashFileDiff !== "(Empty file or binary content)" && (() => {
                        const lines = stashFileDiff.split("\n");
                        const additions = lines.filter(l => l.startsWith("+") && !l.startsWith("+++")).length;
                        const deletions = lines.filter(l => l.startsWith("-") && !l.startsWith("---")).length;
                        return (
                          <div className="stash-diff-stats">
                            <span className="stat-add">+{additions}</span>
                            <span className="stat-del">−{deletions}</span>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <span className="stash-diff-placeholder">No file selected</span>
                  )}
                </div>

                {stashDiffLoading ? (
                  <div className="stash-diff-state-container">
                    <RefreshCw size={24} className="spin-loader" />
                    <span>Fetching stash file diff…</span>
                  </div>
                ) : stashFileDiff ? (
                  stashFileDiff.includes("Binary files") || stashFileDiff === "(Empty file or binary content)" ? (
                    <div className="stash-diff-state-container">
                      <div className="stash-diff-binary-card">
                        <div className="stash-diff-binary-icon">
                          <FileCode size={28} />
                        </div>
                        <div className="stash-diff-binary-title">Binary File</div>
                        <div className="stash-diff-binary-desc">
                          Git detected this as a binary or non-text file ({selectedStashFile?.split("/").pop()}). Direct diff preview is not supported.
                        </div>
                        <div className="stash-diff-binary-filename">
                          {selectedStashFile}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="stash-diff-viewer">
                      {(() => {
                        const lines = stashFileDiff.split("\n");
                        let oldLine = 0;
                        let newLine = 0;
                        const hunkHeaderPattern = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
                        return lines.map((line, i) => {
                          const isAddition = line.startsWith("+") && !line.startsWith("+++");
                          const isDeletion = line.startsWith("-") && !line.startsWith("---");
                          const isHunk = line.startsWith("@@");
                          const isFileHeader = line.startsWith("diff ") || 
                            line.startsWith("index ") || 
                            line.startsWith("---") || 
                            line.startsWith("+++") || 
                            line.startsWith("new file mode") || 
                            line.startsWith("deleted file mode") || 
                            line.startsWith("old mode") || 
                            line.startsWith("new mode") || 
                            line.startsWith("similarity index") ||
                            line.startsWith("rename ");

                          if (isHunk) {
                            const m = line.match(hunkHeaderPattern);
                            if (m) {
                              oldLine = parseInt(m[1], 10) - 1;
                              newLine = parseInt(m[2], 10) - 1;
                            }
                          } else if (isAddition) {
                            newLine++;
                          } else if (isDeletion) {
                            oldLine++;
                          } else if (!isFileHeader) {
                            oldLine++;
                            newLine++;
                          }

                          const lineClass = isAddition ? "addition" : isDeletion ? "deletion" : isHunk ? "hunk" : isFileHeader ? "file-header" : "";
                          const oldNum = (!isHunk && !isFileHeader && !isAddition && oldLine > 0) ? oldLine : "";
                          const newNum = (!isHunk && !isFileHeader && !isDeletion && newLine > 0) ? newLine : "";

                          return (
                            <div key={i} className={`stash-diff-line ${lineClass}`}>
                              <span className="stash-diff-gutter old-ln">{oldNum}</span>
                              <span className="stash-diff-gutter new-ln">{newNum}</span>
                              <span className="stash-diff-marker">
                                {isAddition ? "+" : isDeletion ? "−" : isHunk ? "" : " "}
                              </span>
                              <span className="stash-diff-content">{line.substring(isAddition || isDeletion ? 1 : 0)}</span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )
                ) : selectedStashFile ? (
                  <div className="stash-diff-state-container">
                    <FileCode size={32} className="stash-diff-state-icon" />
                    <span>No diff available for this file</span>
                  </div>
                ) : (
                  <div className="stash-diff-state-container">
                    <Eye size={32} className="stash-diff-state-icon" />
                    <span>Select a file from the list to view diff</span>
                  </div>
                )}
              </div>
            </div>

            <div className="stash-footer-actions">
              <div className="stash-footer-group left" ref={restoreDropdownRef}>
                <div className="split-dropdown-container">
                  <button 
                    className="stash-action-btn primary split-main-btn"
                    onClick={() => {
                      if (checkedStashFiles.size > 0 && checkedStashFiles.size < stashFiles.length) {
                        restoreSelectedStashFiles();
                      } else {
                        applyStash(selectedStashIndex);
                      }
                    }}
                    title={checkedStashFiles.size > 0 && checkedStashFiles.size < stashFiles.length ? `Restore ${checkedStashFiles.size} selected file(s)` : "Restore stash changes into working directory"}
                  >
                    <Archive size={14} />
                    <span>
                      {checkedStashFiles.size > 0 && checkedStashFiles.size < stashFiles.length
                        ? `Restore Selected (${checkedStashFiles.size})`
                        : "Restore Stash"}
                    </span>
                  </button>

                  <button 
                    className="stash-action-btn primary split-caret-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsRestoreDropdownOpen(!isRestoreDropdownOpen);
                    }}
                    title="More restore options"
                    type="button"
                  >
                    <ChevronDown size={14} />
                  </button>

                  {isRestoreDropdownOpen && (
                    <div className="split-dropdown-menu">
                      <div 
                        className="split-dropdown-item"
                        onClick={() => {
                          if (selectedStashIndex !== null) {
                            applyStash(selectedStashIndex);
                          }
                          setIsRestoreDropdownOpen(false);
                        }}
                      >
                        <Archive size={15} style={{ color: "var(--accent-purple-bright)" }} />
                        <div className="split-dropdown-item-text">
                          <span className="title">Apply Stash</span>
                          <span className="desc">Restores changes and keeps stash in your list</span>
                        </div>
                      </div>

                      <div 
                        className="split-dropdown-item"
                        onClick={() => {
                          if (selectedStashIndex !== null) {
                            popStash(selectedStashIndex);
                          }
                          setIsRestoreDropdownOpen(false);
                        }}
                      >
                        <FolderSync size={15} style={{ color: "var(--accent-blue, #89b4fa)" }} />
                        <div className="split-dropdown-item-text">
                          <span className="title">Pop Stash</span>
                          <span className="desc">Restores changes and deletes stash from list</span>
                        </div>
                      </div>

                      {checkedStashFiles.size > 0 && (
                        <div 
                          className="split-dropdown-item"
                          onClick={() => {
                            restoreSelectedStashFiles();
                            setIsRestoreDropdownOpen(false);
                          }}
                        >
                          <RefreshCcw size={15} style={{ color: "var(--color-staged)" }} />
                          <div className="split-dropdown-item-text">
                            <span className="title">Restore Selected ({checkedStashFiles.size})</span>
                            <span className="desc">Restores only checked files into working tree</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="stash-footer-group right">
                <button 
                  className="stash-action-btn danger" 
                  onClick={() => dropStash(selectedStashIndex)} 
                  title="Discard stash entry permanently"
                >
                  <Trash2 size={14} />
                  <span>Discard Stash</span>
                </button>
                <button 
                  className="stash-action-btn close" 
                  onClick={() => {
                    setDialogType(null);
                    setSelectedStashIndex(null);
                    setIsRestoreDropdownOpen(false);
                  }}
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE BRANCH CONFIRM DIALOG */}
        {dialogType === "delete-branch-confirm" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--color-text-main)" }}>
              Are you sure you want to delete the branch <strong>{pendingDeleteBranch}</strong>? This action cannot be undone.
            </span>
            <div className="dialog-actions" style={{ marginTop: "8px" }}>
              <button className="dialog-button secondary" onClick={() => { setDialogType(null); setPendingDeleteBranch(null); }}>Cancel</button>
              <button className="dialog-button" style={{ background: "var(--color-deleted)", color: "white" }} onClick={() => executeDeleteBranch(true)}>Delete Branch</button>
            </div>
          </div>
        )}

        {/* FORCE DELETE BRANCH CONFIRM DIALOG */}
        {dialogType === "git-delete-force-confirm" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--color-text-main)" }}>
              The branch <strong>{pendingDeleteBranch}</strong> is not fully merged. Force deleting it will discard any unmerged work.
            </span>
            <div className="dialog-actions" style={{ marginTop: "8px" }}>
              <button className="dialog-button secondary" onClick={() => { setDialogType(null); setPendingDeleteBranch(null); }}>Cancel</button>
              <button className="dialog-button" style={{ background: "var(--color-deleted)", color: "white" }} onClick={() => executeDeleteBranch(true)}>Force Delete</button>
            </div>
          </div>
        )}

        {/* DISCARD CHANGES CONFIRM DIALOG */}
        {dialogType === "discard-changes-confirm" && pendingDiscardFiles && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--color-text-main)", lineHeight: 1.45 }}>
              Are you sure you want to discard changes in {pendingDiscardFiles.length === 1 ? (
                <><strong>{pendingDiscardFiles[0]}</strong></>
              ) : (
                <><strong>{pendingDiscardFiles.length} files</strong></>
              )}? This will revert modified files to the index and permanently delete untracked files from disk. This action cannot be undone.
            </span>
            {pendingDiscardFiles.length > 1 && (
              <div style={{ maxHeight: "140px", overflowY: "auto", background: "rgba(0, 0, 0, 0.25)", borderRadius: "6px", padding: "8px 10px", display: "flex", flexDirection: "column", gap: "4px", border: "1px solid var(--border-color)" }}>
                {pendingDiscardFiles.map(path => (
                  <span key={path} style={{ fontSize: "0.74rem", fontFamily: "var(--font-mono)", color: "var(--color-text-muted)" }}>
                    {path}
                  </span>
                ))}
              </div>
            )}
            <div className="dialog-actions" style={{ marginTop: "8px" }}>
              <button 
                type="button" 
                className="dialog-button secondary" 
                onClick={() => { setDialogType(null); if (setPendingDiscardFiles) setPendingDiscardFiles(null); }}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="dialog-button" 
                style={{ background: "var(--color-deleted)", color: "white" }} 
                onClick={handleExecuteDiscardChanges}
              >
                Discard Changes
              </button>
            </div>
          </div>
        )}

        {/* REVERT COMMIT CONFIRM DIALOG */}
        {dialogType === "revert-commit-confirm" && targetCommitForAction && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{
              background: "rgba(0, 0, 0, 0.25)",
              border: "1px solid var(--border-color)",
              borderRadius: "8px",
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="commit-sha-badge" style={{ marginBottom: 0 }}>
                  {targetCommitForAction.short_id || targetCommitForAction.id.substring(0, 8)}
                </span>
                <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>
                  {new Date(targetCommitForAction.timestamp * 1000).toLocaleString()}
                </span>
              </div>
              <div style={{ fontSize: "0.86rem", fontWeight: 500, color: "var(--color-text-bright)" }}>
                {targetCommitForAction.message}
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                {targetCommitForAction.author}
              </div>
            </div>

            <p style={{ fontSize: "0.82rem", color: "var(--color-text-main)", lineHeight: 1.5, margin: 0 }}>
              This will create a new inverse commit that rolls back all the changes introduced by this commit. Your repository history is preserved safely.
            </p>

            <div className="dialog-actions" style={{ marginTop: "6px" }}>
              <button
                type="button"
                className="dialog-button secondary"
                onClick={() => {
                  setDialogType(null);
                  if (setTargetCommitForAction) setTargetCommitForAction(null);
                }}
                disabled={isExecutingCommitAction}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dialog-button"
                style={{
                  background: "var(--accent-purple)",
                  color: "#11111b",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onClick={() => handleExecuteRevertCommit?.(targetCommitForAction)}
                disabled={isExecutingCommitAction}
              >
                {isExecutingCommitAction ? (
                  <>
                    <RefreshCw size={13} className="spin-slow" />
                    <span>Reverting...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={13} />
                    <span>Revert Commit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* REMOVE COMMIT CONFIRM DIALOG */}
        {dialogType === "remove-commit-confirm" && targetCommitForAction && (() => {
          const isHead = Boolean(
            (commits && commits.length > 0 && commits[0].id === targetCommitForAction.id) ||
            targetCommitForAction.branches?.some(b => b === currentBranch || b.endsWith(`/${currentBranch}`))
          );
          const isRoot = !targetCommitForAction.parents || targetCommitForAction.parents.length === 0;

          return (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{
                background: "rgba(0, 0, 0, 0.25)",
                border: "1px solid var(--border-color)",
                borderRadius: "8px",
                padding: "12px 14px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="commit-sha-badge" style={{ marginBottom: 0 }}>
                    {targetCommitForAction.short_id || targetCommitForAction.id.substring(0, 8)}
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>
                    {new Date(targetCommitForAction.timestamp * 1000).toLocaleString()}
                  </span>
                </div>
                <div style={{ fontSize: "0.86rem", fontWeight: 500, color: "var(--color-text-bright)" }}>
                  {targetCommitForAction.message}
                </div>
                <div style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                  {targetCommitForAction.author}
                </div>
              </div>

              {isRoot ? (
                <div style={{
                  padding: "10px 12px",
                  background: "rgba(243, 139, 168, 0.12)",
                  border: "1px solid rgba(243, 139, 168, 0.3)",
                  borderRadius: "6px",
                  fontSize: "0.8rem",
                  color: "var(--color-conflict)",
                }}>
                  Cannot remove the root initial commit of the repository.
                </div>
              ) : isHead ? (
                <>
                  <p style={{ fontSize: "0.82rem", color: "var(--color-text-main)", lineHeight: 1.5, margin: 0 }}>
                    Managing the latest commit on <strong style={{ color: "var(--color-text-bright)" }}>{currentBranch}</strong>. Choose an action:
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {/* Amend */}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        background: removeCommitMode === "amend" ? "rgba(203, 166, 247, 0.08)" : "rgba(0, 0, 0, 0.15)",
                        border: `1px solid ${removeCommitMode === "amend" ? "var(--accent-purple)" : "var(--border-color)"}`,
                        borderRadius: "7px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <input
                        type="radio"
                        name="removeCommitMode"
                        checked={removeCommitMode === "amend"}
                        onChange={() => setRemoveCommitMode("amend")}
                        style={{ marginTop: "3px" }}
                      />
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px", flex: 1 }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-text-bright)", display: "flex", alignItems: "center", gap: "6px" }}>
                          <Edit3 size={13} style={{ color: "var(--accent-purple-bright)" }} />
                          Amend Commit
                        </span>
                        <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                          Update the commit message and combine with currently staged changes.
                        </span>
                      </div>
                    </label>

                    {removeCommitMode === "amend" && (
                      <div style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        padding: "12px",
                        background: "rgba(0, 0, 0, 0.25)",
                        borderRadius: "7px",
                        border: "1px solid var(--border-color)",
                      }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <label style={{ fontSize: "0.73rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                            Commit Summary
                          </label>
                          <input
                            type="text"
                            className="dialog-input"
                            placeholder="Commit summary..."
                            value={amendTitle}
                            onChange={(e) => setAmendTitle(e.target.value)}
                            style={{ width: "100%", boxSizing: "border-box" }}
                            autoFocus
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck="false"
                          />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <label style={{ fontSize: "0.73rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                            Description (Optional)
                          </label>
                          <textarea
                            className="dialog-input"
                            placeholder="Add optional commit description..."
                            value={amendDesc}
                            onChange={(e) => setAmendDesc(e.target.value)}
                            rows={2}
                            style={{ width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)" }}
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck="false"
                          />
                        </div>
                        {stagedFiles && stagedFiles.length > 0 ? (
                          <div style={{ fontSize: "0.73rem", color: "var(--color-staged)", fontWeight: 500 }}>
                            ✓ {stagedFiles.length} staged file(s) will be included into this amended commit
                          </div>
                        ) : (
                          <div style={{ fontSize: "0.73rem", color: "var(--color-text-muted)" }}>
                            No newly staged files. Only the commit message will be amended.
                          </div>
                        )}
                      </div>
                    )}

                    {/* Mixed */}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        background: removeCommitMode === "mixed" ? "rgba(203, 166, 247, 0.08)" : "rgba(0, 0, 0, 0.15)",
                        border: `1px solid ${removeCommitMode === "mixed" ? "var(--accent-purple)" : "var(--border-color)"}`,
                        borderRadius: "7px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <input
                        type="radio"
                        name="removeCommitMode"
                        checked={removeCommitMode === "mixed"}
                        onChange={() => setRemoveCommitMode("mixed")}
                        style={{ marginTop: "3px" }}
                      />
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-text-bright)" }}>
                          Keep changes in Working Tree (Unstaged)
                        </span>
                        <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                          Undoes the commit. All modifications remain as unstaged files on disk.
                        </span>
                      </div>
                    </label>

                    {/* Soft */}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        background: removeCommitMode === "soft" ? "rgba(203, 166, 247, 0.08)" : "rgba(0, 0, 0, 0.15)",
                        border: `1px solid ${removeCommitMode === "soft" ? "var(--accent-purple)" : "var(--border-color)"}`,
                        borderRadius: "7px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <input
                        type="radio"
                        name="removeCommitMode"
                        checked={removeCommitMode === "soft"}
                        onChange={() => setRemoveCommitMode("soft")}
                        style={{ marginTop: "3px" }}
                      />
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-text-bright)" }}>
                          Keep changes Staged
                        </span>
                        <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                          Undoes the commit. All modifications stay staged in the index ready to re-commit.
                        </span>
                      </div>
                    </label>

                    {/* Hard */}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        background: removeCommitMode === "hard" ? "rgba(243, 139, 168, 0.08)" : "rgba(0, 0, 0, 0.15)",
                        border: `1px solid ${removeCommitMode === "hard" ? "var(--color-conflict)" : "var(--border-color)"}`,
                        borderRadius: "7px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <input
                        type="radio"
                        name="removeCommitMode"
                        checked={removeCommitMode === "hard"}
                        onChange={() => setRemoveCommitMode("hard")}
                        style={{ marginTop: "3px" }}
                      />
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-conflict)" }}>
                          Discard changes completely
                        </span>
                        <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                          Permanently deletes the commit and all file changes introduced by it.
                        </span>
                      </div>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ fontSize: "0.82rem", color: "var(--color-text-main)", lineHeight: 1.5, margin: 0 }}>
                    This commit is not the latest commit on branch <strong>{currentBranch}</strong>. You can drop it from your branch history:
                  </p>

                  <div style={{
                    padding: "10px 12px",
                    background: "rgba(0, 0, 0, 0.2)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "7px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-text-bright)" }}>
                      Drop this commit
                    </span>
                    <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                      Replays subsequent commits on top of this commit's parent, removing this commit from the branch history.
                    </span>
                  </div>

                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: "rgba(203, 166, 247, 0.06)",
                    border: "1px solid rgba(203, 166, 247, 0.2)",
                    borderRadius: "6px",
                    fontSize: "0.76rem",
                  }}>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      Already pushed this commit? Reverting is safer:
                    </span>
                    <button
                      type="button"
                      style={{
                        background: "transparent",
                        border: "1px solid var(--accent-purple)",
                        borderRadius: "4px",
                        color: "var(--accent-purple-bright)",
                        fontSize: "0.72rem",
                        padding: "2px 8px",
                        cursor: "pointer",
                      }}
                      onClick={() => setDialogType("revert-commit-confirm")}
                    >
                      Revert Instead
                    </button>
                  </div>
                </>
              )}

              <div className="dialog-actions" style={{ marginTop: "6px" }}>
                <button
                  type="button"
                  className="dialog-button secondary"
                  onClick={() => {
                    setDialogType(null);
                    if (setTargetCommitForAction) setTargetCommitForAction(null);
                  }}
                  disabled={isExecutingCommitAction}
                >
                  Cancel
                </button>
                {!isRoot && (
                  <button
                    type="button"
                    className="dialog-button"
                    style={{
                      background: removeCommitMode === "hard" ? "var(--color-conflict)" : "var(--accent-purple)",
                      color: removeCommitMode === "hard" ? "#ffffff" : "#11111b",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                    onClick={() => {
                      if (removeCommitMode === "amend") {
                        handleExecuteAmendCommit?.(amendTitle, amendDesc);
                      } else {
                        handleExecuteRemoveCommit?.(targetCommitForAction, removeCommitMode);
                      }
                    }}
                    disabled={isExecutingCommitAction || (removeCommitMode === "amend" && !amendTitle.trim())}
                  >
                    {isExecutingCommitAction ? (
                      <>
                        <RefreshCw size={13} className="spin-slow" />
                        <span>{removeCommitMode === "amend" ? "Amending..." : "Removing..."}</span>
                      </>
                    ) : (
                      <>
                        {removeCommitMode === "amend" ? (
                          <>
                            <Edit3 size={13} />
                            <span>Amend Commit</span>
                          </>
                        ) : (
                          <>
                            <Trash2 size={13} />
                            <span>
                              {removeCommitMode === "hard"
                                ? "Discard Commit & Changes"
                                : removeCommitMode === "drop"
                                  ? "Drop Commit"
                                  : "Undo Commit"}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* AMEND COMMIT DIALOG */}
        {dialogType === "amend-commit" && targetCommitForAction && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              background: "rgba(0, 0, 0, 0.25)",
              border: "1px solid var(--border-color)",
              borderRadius: "7px",
            }}>
              <span className="commit-sha-badge" style={{ marginBottom: 0 }}>
                {targetCommitForAction.short_id || targetCommitForAction.id.substring(0, 8)}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                {stagedFiles && stagedFiles.length > 0 ? (
                  <span style={{ color: "var(--color-staged)", fontWeight: 500 }}>
                    {stagedFiles.length} staged file(s) will be included
                  </span>
                ) : (
                  <span>Commit message will be updated</span>
                )}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Commit Summary
              </label>
              <input
                type="text"
                className="dialog-input"
                placeholder="Commit summary..."
                value={amendTitle}
                onChange={(e) => setAmendTitle(e.target.value)}
                style={{ width: "100%", boxSizing: "border-box" }}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Description (Optional)
              </label>
              <textarea
                className="dialog-input"
                placeholder="Add optional commit description..."
                value={amendDesc}
                onChange={(e) => setAmendDesc(e.target.value)}
                rows={3}
                style={{ width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)" }}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>

            <div className="dialog-actions" style={{ marginTop: "4px" }}>
              <button
                type="button"
                className="dialog-button secondary"
                onClick={() => {
                  setDialogType(null);
                  if (setTargetCommitForAction) setTargetCommitForAction(null);
                }}
                disabled={isExecutingCommitAction}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dialog-button"
                style={{
                  background: "var(--accent-purple)",
                  color: "#11111b",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onClick={() => handleExecuteAmendCommit?.(amendTitle, amendDesc)}
                disabled={isExecutingCommitAction || !amendTitle.trim()}
              >
                {isExecutingCommitAction ? (
                  <>
                    <RefreshCw size={13} className="spin-slow" />
                    <span>Amending...</span>
                  </>
                ) : (
                  <>
                    <Edit3 size={13} />
                    <span>Amend Commit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* CREATE TAG ON COMMIT DIALOG */}
        {dialogType === "create-tag" && targetCommitForAction && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              background: "rgba(0, 0, 0, 0.25)",
              border: "1px solid var(--border-color)",
              borderRadius: "7px",
            }}>
              <span className="commit-sha-badge" style={{ marginBottom: 0 }}>
                {targetCommitForAction.short_id || targetCommitForAction.id.substring(0, 8)}
              </span>
              <span style={{ fontSize: "0.78rem", color: "var(--color-text-bright)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "260px" }}>
                {targetCommitForAction.message}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Tag Name
              </label>
              <input
                type="text"
                className="dialog-input"
                placeholder="e.g. v1.0.0, release-2.1..."
                value={tagNameInput}
                onChange={(e) => setTagNameInput(e.target.value)}
                style={{ width: "100%", boxSizing: "border-box" }}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagNameInput.trim()) {
                    handleExecuteCreateTag?.(tagNameInput, tagMessageInput, targetCommitForAction.id);
                  }
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Tag Message (Optional)
              </label>
              <textarea
                className="dialog-input"
                placeholder="Add an optional message for an annotated tag..."
                value={tagMessageInput}
                onChange={(e) => setTagMessageInput(e.target.value)}
                rows={2}
                style={{ width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)" }}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>

            <div className="dialog-actions" style={{ marginTop: "4px" }}>
              <button
                type="button"
                className="dialog-button secondary"
                onClick={() => {
                  setDialogType(null);
                  if (setTargetCommitForAction) setTargetCommitForAction(null);
                }}
                disabled={isExecutingCommitAction}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dialog-button"
                style={{
                  background: "var(--accent-purple)",
                  color: "#11111b",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onClick={() => handleExecuteCreateTag?.(tagNameInput, tagMessageInput, targetCommitForAction.id)}
                disabled={isExecutingCommitAction || !tagNameInput.trim()}
              >
                {isExecutingCommitAction ? (
                  <>
                    <RefreshCw size={13} className="spin-slow" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Tag size={13} />
                    <span>Create Tag</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* CHECKOUT CONFLICT DIALOG */}
        {dialogType === "checkout-conflict" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <p style={{ fontSize: "0.82rem", color: "var(--color-text-main)", lineHeight: 1.5, margin: 0 }}>
              You have uncommitted changes on branch <span className="branch-inline-badge">{currentBranch}</span>. What would you like to do with these changes when switching to <span className="branch-inline-badge">{pendingCheckoutBranch}</span>?
            </p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div className="conflict-option-card" onClick={handleCheckoutBringChanges}>
                <div className="conflict-option-icon conflict-option-icon--carry">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </div>
                <div className="conflict-option-text">
                  <span className="conflict-option-title">Bring my changes to {pendingCheckoutBranch}</span>
                  <span className="conflict-option-desc">Your uncommitted files will be carried over to {pendingCheckoutBranch}.</span>
                </div>
                <svg className="conflict-option-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
              </div>

              <div className="conflict-option-card" onClick={handleCheckoutStashChanges}>
                <div className="conflict-option-icon conflict-option-icon--stash">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
                </div>
                <div className="conflict-option-text">
                  <span className="conflict-option-title">Leave my changes on {currentBranch} (Stash)</span>
                  <span className="conflict-option-desc">Stash uncommitted changes on {currentBranch} before switching.</span>
                </div>
                <svg className="conflict-option-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
              </div>
            </div>

            <div className="dialog-actions">
              <button 
                className="dialog-button secondary" 
                style={{ width: "100%" }}
                onClick={() => {
                  setDialogType(null);
                  setPendingCheckoutBranch(null);
                  if (setPendingCheckoutArgs) setPendingCheckoutArgs(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* DIRECTORY NOT GIT CONFIRM DIALOG */}
        {dialogType === "git-init-confirm" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-main)" }}>
              The folder <strong>{pendingWorkspacePath}</strong> is not an active Git repository. What would you like to do?
            </span>
            
            <button 
              className="sync-button" 
              style={{ background: "var(--accent-button)" }}
              onClick={handleInitializeGitWorkspace}
            >
              Initialize a new Git repository here
            </button>
            
            <button 
              className="sync-button" 
              style={{ background: "var(--bg-active)", border: "1px solid var(--border-color)" }}
              onClick={handleCloneOptionWorkspace}
            >
              Clone a remote Git repository into this folder
            </button>

            <div className="dialog-actions" style={{ marginTop: "6px" }}>
              <button 
                className="dialog-button secondary" 
                style={{ width: "100%" }}
                onClick={() => {
                  setDialogType(null);
                  setPendingWorkspacePath("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* ADD WORKSPACE PROJECT */}
        {dialogType === "workspace-add" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
              Select a local folder on your computer to add as a workspace project, or clone a remote repository:
            </span>
            
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input 
                className="dialog-input"
                style={{ flex: 1 }}
                value={dialogInput}
                onChange={(e) => setDialogInput(e.target.value)}
                placeholder="Selected folder path..."
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
              <button 
                className="dialog-button secondary"
                style={{ display: "flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
                type="button"
                onClick={async () => {
                  try {
                    const folder = await invoke<string | null>("select_folder");
                    if (folder) {
                      setDialogInput(folder);
                    }
                  } catch (err: any) {
                    console.error(err);
                  }
                }}
                title="Open native folder picker"
              >
                <FolderPlus size={15} />
                Browse...
              </button>
            </div>
            
            <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
              <button 
                className="sync-button" 
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                onClick={async () => {
                  if (!dialogInput) {
                    try {
                      const folder = await invoke<string | null>("select_folder");
                      if (folder) {
                        setDialogInput(folder);
                        const targetPath = folder;
                        try {
                          await invoke("get_git_status", { repoPath: targetPath });
                          const newList = [...workspaces];
                          if (!newList.includes(targetPath)) {
                            newList.push(targetPath);
                          }
                          setWorkspaces(newList);
                          localStorage.setItem("sn_workspaces", JSON.stringify(newList));
                          setRepoPath(targetPath);
                          setDialogType(null);
                          setDialogInput("");
                          await refreshRepository(targetPath);
                        } catch (err: any) {
                          setPendingWorkspacePath(targetPath);
                          setDialogType("git-init-confirm");
                          setDialogInput("");
                        }
                      }
                    } catch (err: any) {
                      console.error(err);
                    }
                    return;
                  }
                  handleWorkspaceAddSubmit();
                }}
              >
                <FolderPlus size={14} />
                {dialogInput ? "Open Selected Folder" : "Choose Folder..."}
              </button>
              
              <button 
                className="sync-button" 
                style={{ flex: 1, background: "var(--bg-active)", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                onClick={() => {
                  setDialogInput2(dialogInput);
                  setDialogInput("");
                  setDialogType("clone");
                }}
              >
                <FolderSync size={14} />
                Clone Remote Repo
              </button>
            </div>
          </div>
        )}

        {/* CONNECT GITHUB ACCOUNT */}
        {dialogType === "login" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <button className="sync-button" style={{ background: "var(--accent-button)", padding: "10px 14px", fontWeight: 600 }} onClick={loginGitHubOAuth}>
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "6px" }}><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
              Authorize via Browser (OAuth)
            </button>
            <div style={{ textAlign: "center", color: "var(--color-text-muted)", fontSize: "0.75rem", letterSpacing: "0.05em" }}>— OR USE PERSONAL ACCESS TOKEN —</div>
            <input 
              className="dialog-input"
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              type="password"
              placeholder="Paste GitHub Personal Access Token (PAT)..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <div className="dialog-actions">
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button className="dialog-button primary" onClick={handlePATLogin} disabled={!dialogInput}>
                Connect via PAT
              </button>
            </div>
          </div>
        )}

        {/* CLONE REMOTE REPOS */}
        {dialogType === "clone" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>Select a repository, or enter the Git clone HTTPS/SSH URL:</span>
            {githubRepos.length > 0 && (() => {
              const selectedRepo = githubRepos.find(r => r.clone_url === dialogInput);
              const filteredRepos = githubRepos.filter(r => {
                if (!cloneRepoSearchQuery.trim()) return true;
                const q = cloneRepoSearchQuery.toLowerCase();
                return r.full_name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q);
              });

              return (
                <div className="modern-branch-select-container" ref={cloneRepoDropdownRef}>
                  <button
                    type="button"
                    className={`modern-branch-select-trigger ${isCloneRepoDropdownOpen ? 'active' : ''}`}
                    onClick={() => setIsCloneRepoDropdownOpen(!isCloneRepoDropdownOpen)}
                    disabled={isCloningRepo}
                    aria-haspopup="listbox"
                    aria-expanded={isCloneRepoDropdownOpen}
                  >
                    <div className="modern-branch-select-value">
                      <Globe size={14} className="modern-branch-icon remote" />
                      <span className="modern-branch-name" style={{ fontWeight: selectedRepo ? 500 : 400, color: selectedRepo ? 'var(--color-text-bright)' : 'var(--color-text-muted)' }}>
                        {selectedRepo ? selectedRepo.full_name : '-- Choose from your GitHub repositories --'}
                      </span>
                      {selectedRepo && (
                        <span className={`modern-branch-badge ${selectedRepo.private ? 'local' : 'remote'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          {selectedRepo.private ? <Lock size={10} /> : <Globe size={10} />}
                          <span>{selectedRepo.private ? 'Private' : 'Public'}</span>
                        </span>
                      )}
                    </div>
                    <ChevronDown
                      size={14}
                      className={`modern-branch-chevron ${isCloneRepoDropdownOpen ? 'open' : ''}`}
                    />
                  </button>

                  {isCloneRepoDropdownOpen && (
                    <div className="modern-branch-dropdown-menu" role="listbox" style={{ zIndex: 1000 }}>
                      <div className="modern-branch-search-box">
                        <Search size={13} className="modern-branch-search-icon" />
                        <input
                          ref={cloneRepoSearchInputRef}
                          type="text"
                          className="modern-branch-search-input"
                          placeholder="Search GitHub repositories..."
                          value={cloneRepoSearchQuery}
                          onChange={(e) => setCloneRepoSearchQuery(e.target.value)}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck="false"
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setIsCloneRepoDropdownOpen(false);
                            }
                          }}
                        />
                        {cloneRepoSearchQuery && (
                          <button
                            type="button"
                            className="modern-branch-search-clear"
                            onClick={() => setCloneRepoSearchQuery('')}
                            title="Clear search"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>

                      <div className="modern-branch-list" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        {selectedRepo && (
                          <div
                            role="option"
                            className="modern-branch-item"
                            style={{ opacity: 0.65, fontStyle: 'italic', borderBottom: '1px solid var(--border-color)', marginBottom: '3px', paddingBottom: '5px' }}
                            onClick={() => {
                              setDialogInput('');
                              setIsCloneRepoDropdownOpen(false);
                              setCloneRepoSearchQuery('');
                            }}
                          >
                            <div className="modern-branch-item-left">
                              <X size={12} className="modern-branch-icon" />
                              <span className="modern-branch-item-text" style={{ fontSize: '0.74rem' }}>Clear selection</span>
                            </div>
                          </div>
                        )}

                        {filteredRepos.length === 0 ? (
                          <div className="modern-branch-empty">
                            No repositories match "{cloneRepoSearchQuery}"
                          </div>
                        ) : (
                          filteredRepos.map(repo => {
                            const isSelected = dialogInput === repo.clone_url;
                            return (
                              <div
                                key={repo.full_name}
                                role="option"
                                aria-selected={isSelected}
                                className={`modern-branch-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setDialogInput(repo.clone_url);
                                  if (!dialogInput2.trim()) {
                                    setDialogInput2(repo.name);
                                  }
                                  setIsCloneRepoDropdownOpen(false);
                                  setCloneRepoSearchQuery('');
                                }}
                              >
                                <div className="modern-branch-item-left">
                                  <Globe size={13} className="modern-branch-icon remote" />
                                  <span className="modern-branch-item-text">{repo.full_name}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                  <span className={`modern-branch-badge ${repo.private ? 'local' : 'remote'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                    {repo.private ? <Lock size={10} /> : <Globe size={10} />}
                                    <span>{repo.private ? 'Private' : 'Public'}</span>
                                  </span>
                                  {isSelected && <Check size={14} className="modern-branch-check" />}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
            <input 
              className="dialog-input"
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              placeholder="Or enter git URL (https://github.com/...)"
              disabled={isCloningRepo}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input 
                className="dialog-input"
                style={{ flex: 1 }}
                value={dialogInput2}
                onChange={(e) => setDialogInput2(e.target.value)}
                placeholder="Local destination path..."
                disabled={isCloningRepo}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
              <button 
                className="dialog-button secondary"
                style={{ display: "flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
                type="button"
                disabled={isCloningRepo}
                onClick={async () => {
                  try {
                    const folder = await invoke<string | null>("select_folder");
                    if (folder) {
                      setDialogInput2(folder);
                    }
                  } catch (err: any) {
                    console.error(err);
                  }
                }}
                title="Open native folder picker"
              >
                <FolderPlus size={15} />
                Browse...
              </button>
            </div>
            <div className="dialog-actions">
              <button className="dialog-button secondary" onClick={() => setDialogType(null)} disabled={isCloningRepo}>Cancel</button>
              <button 
                className="dialog-button primary" 
                onClick={handleCloneRepo} 
                disabled={!dialogInput || !dialogInput2 || isCloningRepo}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                {isCloningRepo ? (
                  <>
                    <RefreshCw size={13} className="spin-icon" />
                    <span>Cloning Repository...</span>
                  </>
                ) : (
                  <span>Clone Repository</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* CREATE PULL REQUEST */}
        {dialogType === "pr-create" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
              Create PR to merge branch <strong>{currentBranch}</strong> into base branch <strong>main</strong>.
            </span>
            <input 
              className="dialog-input"
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              placeholder="Pull request title..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <textarea 
              className="dialog-input"
              style={{ minHeight: "70px", resize: "vertical" }}
              value={dialogInput2}
              onChange={(e) => setDialogInput2(e.target.value)}
              placeholder="Pull request description..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <div className="dialog-actions">
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button className="dialog-button primary" onClick={handleCreatePR} disabled={!dialogInput}>
                Publish Pull Request
              </button>
            </div>
          </div>
        )}

        {/* CREATE BRANCH DIALOG */}
        {dialogType === "branch" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {targetCommitForBranch && (
              <div className="dialog-commit-summary-card">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "6px" }}>
                  <span className="commit-sha-badge" style={{ display: "inline-flex", alignItems: "center", gap: "5px", marginBottom: 0 }}>
                    <GitCommit size={12} style={{ color: "var(--accent-purple-bright)" }} />
                    <span>{targetCommitForBranch.short_id || targetCommitForBranch.id.substring(0, 8)}</span>
                  </span>
                  <span style={{ fontSize: "0.74rem", color: "var(--color-text-muted)" }}>
                    {targetCommitForBranch.author}
                  </span>
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--color-text-bright)", fontWeight: 500, lineHeight: 1.4, wordBreak: "break-word" }}>
                  {targetCommitForBranch.message}
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.76rem", color: "var(--color-text-muted)", fontWeight: 500 }}>
                New Branch Name
              </label>
              <input 
                className="dialog-input"
                autoFocus
                value={dialogInput}
                onChange={(e) => setDialogInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && dialogInput.trim()) {
                    handleDialogSubmit();
                  }
                }}
                placeholder={targetCommitForBranch ? "e.g. feature/my-branch" : "new-branch-name"}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>

            <label style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: "8px", 
              fontSize: "0.78rem", 
              color: "var(--color-text-main)", 
              cursor: "pointer",
              userSelect: "none"
            }}>
              <input 
                type="checkbox"
                checked={checkoutNewBranch}
                onChange={(e) => setCheckoutNewBranch?.(e.target.checked)}
                style={{ accentColor: "var(--accent-purple)", cursor: "pointer" }}
              />
              <span>Checkout branch after creating</span>
            </label>

            <div className="dialog-actions" style={{ marginTop: "4px" }}>
              <button 
                type="button"
                className="dialog-button secondary" 
                onClick={() => {
                  setDialogType(null);
                  if (setTargetCommitForBranch) setTargetCommitForBranch(null);
                }}
              >
                Cancel
              </button>
              <button 
                type="button"
                className="dialog-button primary" 
                onClick={handleDialogSubmit}
                disabled={!dialogInput.trim()}
              >
                <GitBranch size={13} />
                <span>Create Branch</span>
              </button>
            </div>
          </div>
        )}

        {/* CHECKOUT BRANCH DIALOG */}
        {dialogType === "checkout" && (
          <>
            <input 
              className="dialog-input"
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              placeholder="branch-to-checkout"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <div className="dialog-actions">
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button className="dialog-button primary" onClick={handleDialogSubmit}>Submit</button>
            </div>
          </>
        )}

        {/* MERGE / REBASE BRANCH DIALOG */}
        {dialogType === "merge-rebase" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{
              display: "flex",
              background: "var(--bg-app)",
              borderRadius: "6px",
              padding: "3px",
              border: "1px solid var(--border-color)"
            }}>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: "6px 12px",
                  border: "none",
                  borderRadius: "4px",
                  background: mergeRebaseMode === "merge" ? "var(--bg-panel-secondary)" : "transparent",
                  color: mergeRebaseMode === "merge" ? "var(--color-text-bright)" : "var(--color-text-muted)",
                  fontWeight: mergeRebaseMode === "merge" ? 600 : 400,
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px"
                }}
                onClick={() => setMergeRebaseMode("merge")}
              >
                <GitMerge size={14} style={{ color: "var(--color-modified)" }} />
                Merge Branch
              </button>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: "6px 12px",
                  border: "none",
                  borderRadius: "4px",
                  background: mergeRebaseMode === "rebase" ? "var(--bg-panel-secondary)" : "transparent",
                  color: mergeRebaseMode === "rebase" ? "var(--color-text-bright)" : "var(--color-text-muted)",
                  fontWeight: mergeRebaseMode === "rebase" ? 600 : 400,
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px"
                }}
                onClick={() => setMergeRebaseMode("rebase")}
              >
                <GitCommit size={14} style={{ color: "var(--accent-purple)" }} />
                Rebase Branch
              </button>
            </div>

            <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
              {mergeRebaseMode === "merge" ? (
                <span>Integrate changes from selected branch into current branch (<strong>{currentBranch}</strong>).</span>
              ) : (
                <span>Reapply commits from current branch (<strong>{currentBranch}</strong>) onto top of selected branch.</span>
              )}
            </div>

            {(() => {
              const query = targetBranchSearch.trim().toLowerCase();
              const availableLocal = branchList.filter(b => b !== currentBranch);
              const filteredLocal = availableLocal.filter(b => !query || b.toLowerCase().includes(query));
              const filteredRemote = remoteBranches.filter(r => !query || r.toLowerCase().includes(query));
              const isTargetRemote = remoteBranches.includes(targetMergeBranch);

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", fontWeight: 500, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{mergeRebaseMode === "merge" ? `Select branch to merge into '${currentBranch}':` : `Select branch to rebase '${currentBranch}' onto:`}</span>
                    {targetMergeBranch && (
                      <span style={{ fontSize: "0.7rem", color: isTargetRemote ? "var(--accent-blue)" : "var(--accent-purple-bright)", fontFamily: "var(--font-mono)" }}>
                        {isTargetRemote ? "remote" : "local"}
                      </span>
                    )}
                  </label>

                  <div className="modern-branch-select-container" ref={targetBranchDropdownRef}>
                    <button
                      type="button"
                      className={`modern-branch-select-trigger ${isTargetBranchDropdownOpen ? 'active' : ''}`}
                      onClick={() => setIsTargetBranchDropdownOpen(prev => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={isTargetBranchDropdownOpen}
                    >
                      <div className="modern-branch-select-value">
                        {isTargetRemote ? (
                          <Globe size={14} className="modern-branch-icon remote" />
                        ) : (
                          <GitBranch size={14} className="modern-branch-icon local" />
                        )}
                        <span className="modern-branch-name">
                          {targetMergeBranch || "Select a branch..."}
                        </span>
                        {targetMergeBranch && (
                          <span className={`modern-branch-badge ${isTargetRemote ? 'remote' : 'local'}`}>
                            {isTargetRemote ? "remote" : "local"}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        size={14}
                        className={`modern-branch-chevron ${isTargetBranchDropdownOpen ? 'open' : ''}`}
                      />
                    </button>

                    {isTargetBranchDropdownOpen && (
                      <div className="modern-branch-dropdown-menu" role="listbox">
                        <div className="modern-branch-search-box">
                          <Search size={13} className="modern-branch-search-icon" />
                          <input
                            ref={branchSearchInputRef}
                            type="text"
                            className="modern-branch-search-input"
                            placeholder="Filter branches..."
                            value={targetBranchSearch}
                            onChange={(e) => setTargetBranchSearch(e.target.value)}
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck="false"
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setIsTargetBranchDropdownOpen(false);
                              }
                            }}
                          />
                          {targetBranchSearch && (
                            <button
                              type="button"
                              className="modern-branch-search-clear"
                              onClick={() => setTargetBranchSearch('')}
                              title="Clear search"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>

                        <div className="modern-branch-list">
                          {filteredLocal.length === 0 && filteredRemote.length === 0 ? (
                            <div className="modern-branch-empty">
                              No branches match "{targetBranchSearch}"
                            </div>
                          ) : (
                            <>
                              {filteredLocal.length > 0 && (
                                <div className="modern-branch-group">
                                  <div className="modern-branch-group-header">
                                    <span>Local Branches</span>
                                    <span className="modern-branch-count">{filteredLocal.length}</span>
                                  </div>
                                  {filteredLocal.map(b => {
                                    const isSelected = b === targetMergeBranch;
                                    return (
                                      <div
                                        key={b}
                                        role="option"
                                        aria-selected={isSelected}
                                        className={`modern-branch-item ${isSelected ? 'selected' : ''}`}
                                        onClick={() => {
                                          setTargetMergeBranch(b);
                                          setIsTargetBranchDropdownOpen(false);
                                        }}
                                      >
                                        <div className="modern-branch-item-left">
                                          <GitBranch size={13} className="modern-branch-icon local" />
                                          <span className="modern-branch-item-text">{b}</span>
                                        </div>
                                        {isSelected && <Check size={14} className="modern-branch-check" />}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {filteredRemote.length > 0 && (
                                <div className="modern-branch-group">
                                  <div className="modern-branch-group-header">
                                    <span>Remote Branches</span>
                                    <span className="modern-branch-count">{filteredRemote.length}</span>
                                  </div>
                                  {filteredRemote.map(r => {
                                    const isSelected = r === targetMergeBranch;
                                    return (
                                      <div
                                        key={r}
                                        role="option"
                                        aria-selected={isSelected}
                                        className={`modern-branch-item ${isSelected ? 'selected' : ''}`}
                                        onClick={() => {
                                          setTargetMergeBranch(r);
                                          setIsTargetBranchDropdownOpen(false);
                                        }}
                                      >
                                        <div className="modern-branch-item-left">
                                          <Globe size={13} className="modern-branch-icon remote" />
                                          <span className="modern-branch-item-text">{r}</span>
                                        </div>
                                        {isSelected && <Check size={14} className="modern-branch-check" />}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="dialog-actions" style={{ marginTop: "10px" }}>
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button
                className="dialog-button"
                style={{
                  background: mergeRebaseMode === "merge" ? "var(--accent-blue)" : "var(--accent-purple)",
                  color: "white"
                }}
                disabled={!targetMergeBranch}
                onClick={handleExecuteMergeOrRebase}
              >
                {mergeRebaseMode === "merge"
                  ? `Merge '${targetMergeBranch}' into '${currentBranch}'`
                  : `Rebase '${currentBranch}' onto '${targetMergeBranch}'`}
              </button>
            </div>
          </div>
        )}

        {/* PULL STRATEGY DIALOG (REBASE OR FULLY MERGE) */}
        {dialogType === "pull-strategy" && (
          <div className="pull-strategy-container">
            <div className="pull-strategy-header">
              Remote <strong style={{ color: "var(--color-text-bright)" }}>{upstreamBranchName || `origin/${currentBranch}`}</strong> has{" "}
              <strong style={{ color: "#fbbf24" }}>{behindCount > 0 ? behindCount : 1} new commit{(behindCount > 1 || behindCount === 0) ? "s" : ""}</strong> ready to integrate into your local branch <strong style={{ color: "var(--color-text-bright)" }}>{currentBranch}</strong>.
              <br />Choose your integration strategy:
            </div>

            <div className="pull-strategy-cards">
              {/* Option 1: Fully Merge */}
              <div 
                className={`pull-strategy-card ${mergeRebaseMode === "merge" ? "selected" : ""}`}
                onClick={() => setMergeRebaseMode("merge")}
              >
                <div className="pull-strategy-icon-box">
                  <GitMerge size={17} />
                </div>
                <div className="pull-strategy-card-body">
                  <div className="pull-strategy-card-title-row">
                    <span className="pull-strategy-card-title">Fully Merge</span>
                  </div>
                  <span className="pull-strategy-card-desc">
                    Integrates remote commits with a merge commit. Preserves exact history, branch topology, and full commit context. Recommended for shared or public branches.
                  </span>
                </div>
              </div>

              {/* Option 2: Rebase */}
              <div 
                className={`pull-strategy-card ${mergeRebaseMode === "rebase" ? "selected" : ""}`}
                onClick={() => setMergeRebaseMode("rebase")}
              >
                <div className="pull-strategy-icon-box">
                  <GitCommit size={17} />
                </div>
                <div className="pull-strategy-card-body">
                  <div className="pull-strategy-card-title-row">
                    <span className="pull-strategy-card-title">Rebase Local Commits</span>
                  </div>
                  <span className="pull-strategy-card-desc">
                    Replays your unpushed local commits on top of incoming remote commits. Keeps history clean, linear, and avoids redundant merge commits.
                  </span>
                </div>
              </div>
            </div>

            {/* Preference Option & Settings Link */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px', marginTop: '2px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.76rem', color: 'var(--color-text-muted)', userSelect: 'none' }}>
                <input 
                  type="checkbox"
                  checked={rememberPullChoice}
                  onChange={e => setRememberPullChoice(e.target.checked)}
                  style={{ cursor: 'pointer', accentColor: 'var(--accent-purple)' }}
                />
                <span>Set as default pull strategy in Settings</span>
              </label>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setDialogType(null);
                    onOpenSettings();
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent-purple-bright)',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 6px',
                    borderRadius: '4px'
                  }}
                  title="Open Settings to customize pull behavior"
                >
                  <Settings size={12} />
                  <span>Configure Settings</span>
                </button>
              )}
            </div>

            <div className="dialog-actions" style={{ marginTop: "6px" }}>
              <button 
                type="button"
                className="dialog-button secondary" 
                onClick={() => setDialogType(null)}
                disabled={isPullingRemote}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dialog-button primary"
                disabled={isPullingRemote}
                onClick={async () => {
                  if (rememberPullChoice) {
                    localStorage.setItem('stagenode_pull_strategy', mergeRebaseMode);
                    invoke('save_global_settings', {
                      settings: {
                        default_pull_strategy: mergeRebaseMode
                      }
                    }).catch(() => {});
                  }
                  setDialogType(null);
                  if (handleGitPull) {
                    await handleGitPull(mergeRebaseMode);
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                {isPullingRemote ? (
                  <>
                    <RefreshCw size={13} className="spin-icon" />
                    <span>Pulling...</span>
                  </>
                ) : mergeRebaseMode === "rebase" ? (
                  <>
                    <GitCommit size={13} />
                    <span>Pull with Rebase</span>
                  </>
                ) : (
                  <>
                    <GitMerge size={13} />
                    <span>Pull with Merge</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* SET REMOTE URL / PUBLISH DIALOG */}
        {(dialogType === "set-remote" || dialogType === "publish") && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
              No remote repository URL is configured for <strong>origin</strong>. Enter the HTTPS or SSH clone URL for your remote repository to publish this branch:
            </span>
            
            <input 
              className="dialog-input"
              value={dialogInput}
              onChange={(e) => setDialogInput(e.target.value)}
              placeholder="e.g. https://github.com/username/repository.git"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSetRemoteUrl();
                }
              }}
            />

            {githubRepos.length > 0 && (() => {
              const selectedRepo = githubRepos.find(r => r.clone_url === dialogInput);
              const filteredRepos = githubRepos.filter(r => {
                if (!remoteRepoSearchQuery.trim()) return true;
                const q = remoteRepoSearchQuery.toLowerCase();
                return r.full_name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q);
              });

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <span style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>Or choose from your GitHub repositories:</span>
                  <div className="modern-branch-select-container" ref={remoteRepoDropdownRef}>
                    <button
                      type="button"
                      className={`modern-branch-select-trigger ${isRemoteRepoDropdownOpen ? 'active' : ''}`}
                      onClick={() => setIsRemoteRepoDropdownOpen(!isRemoteRepoDropdownOpen)}
                      aria-haspopup="listbox"
                      aria-expanded={isRemoteRepoDropdownOpen}
                    >
                      <div className="modern-branch-select-value">
                        <Globe size={14} className="modern-branch-icon remote" />
                        <span className="modern-branch-name" style={{ fontWeight: selectedRepo ? 500 : 400, color: selectedRepo ? 'var(--color-text-bright)' : 'var(--color-text-muted)' }}>
                          {selectedRepo ? selectedRepo.full_name : '-- Choose GitHub Repository --'}
                        </span>
                        {selectedRepo && (
                          <span className={`modern-branch-badge ${selectedRepo.private ? 'local' : 'remote'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            {selectedRepo.private ? <Lock size={10} /> : <Globe size={10} />}
                            <span>{selectedRepo.private ? 'Private' : 'Public'}</span>
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        size={14}
                        className={`modern-branch-chevron ${isRemoteRepoDropdownOpen ? 'open' : ''}`}
                      />
                    </button>

                    {isRemoteRepoDropdownOpen && (
                      <div className="modern-branch-dropdown-menu" role="listbox" style={{ zIndex: 1000 }}>
                        <div className="modern-branch-search-box">
                          <Search size={13} className="modern-branch-search-icon" />
                          <input
                            ref={remoteRepoSearchInputRef}
                            type="text"
                            className="modern-branch-search-input"
                            placeholder="Search GitHub repositories..."
                            value={remoteRepoSearchQuery}
                            onChange={(e) => setRemoteRepoSearchQuery(e.target.value)}
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck="false"
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setIsRemoteRepoDropdownOpen(false);
                              }
                            }}
                          />
                          {remoteRepoSearchQuery && (
                            <button
                              type="button"
                              className="modern-branch-search-clear"
                              onClick={() => setRemoteRepoSearchQuery('')}
                              title="Clear search"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>

                        <div className="modern-branch-list" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                          {selectedRepo && (
                            <div
                              role="option"
                              className="modern-branch-item"
                              style={{ opacity: 0.65, fontStyle: 'italic', borderBottom: '1px solid var(--border-color)', marginBottom: '3px', paddingBottom: '5px' }}
                              onClick={() => {
                                setDialogInput('');
                                setIsRemoteRepoDropdownOpen(false);
                                setRemoteRepoSearchQuery('');
                              }}
                            >
                              <div className="modern-branch-item-left">
                                <X size={12} className="modern-branch-icon" />
                                <span className="modern-branch-item-text" style={{ fontSize: '0.74rem' }}>Clear repository selection</span>
                              </div>
                            </div>
                          )}

                          {filteredRepos.length === 0 ? (
                            <div className="modern-branch-empty">
                              No repositories match "{remoteRepoSearchQuery}"
                            </div>
                          ) : (
                            filteredRepos.map(repo => {
                              const isSelected = dialogInput === repo.clone_url;
                              return (
                                <div
                                  key={repo.full_name}
                                  role="option"
                                  aria-selected={isSelected}
                                  className={`modern-branch-item ${isSelected ? 'selected' : ''}`}
                                  onClick={() => {
                                    setDialogInput(repo.clone_url);
                                    setIsRemoteRepoDropdownOpen(false);
                                    setRemoteRepoSearchQuery('');
                                  }}
                                >
                                  <div className="modern-branch-item-left">
                                    <Globe size={13} className="modern-branch-icon remote" />
                                    <span className="modern-branch-item-text">{repo.full_name}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                    <span className={`modern-branch-badge ${repo.private ? 'local' : 'remote'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                      {repo.private ? <Lock size={10} /> : <Globe size={10} />}
                                      <span>{repo.private ? 'Private' : 'Public'}</span>
                                    </span>
                                    {isSelected && <Check size={14} className="modern-branch-check" />}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="dialog-actions" style={{ marginTop: "6px" }}>
              <button className="dialog-button secondary" onClick={() => setDialogType(null)}>Cancel</button>
              <button 
                className="sync-button" 
                style={{ background: "var(--accent-button)", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                onClick={handleSetRemoteUrl}
              >
                <Globe size={14} />
                Set Remote & Publish
              </button>
            </div>
          </div>
        )}

        {/* PUSH UP TO SELECTED COMMIT DIALOG */}
        {dialogType === "push-commit" && targetCommitForPush && (() => {
          const targetCommitIdx = commits ? commits.findIndex(c => c.id === targetCommitForPush.id) : -1;
          const commitsRemainingLocal = targetCommitIdx > 0 ? commits.slice(0, targetCommitIdx) : [];
          const isAlreadyRemote = targetCommitForPush.branches.some(b => b === `origin/${pushTargetBranch}` || b.startsWith("origin/"));

          return (
            <div style={{ display: "flex", flexDirection: "column", gap: "13px" }}>
              <div style={{ fontSize: "0.74rem", color: "var(--color-text-muted)", lineHeight: 1.45 }}>
                Push your repository history up to this selected commit to remote. Any commits made after this commit will remain purely local and unpushed.
              </div>

              {/* Target Commit Summary Card */}
              <div className="dialog-commit-summary-card" style={{ padding: "9px 12px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "5px" }}>
                  <span className="commit-sha-badge" style={{ marginBottom: 0, fontSize: "0.7rem", padding: "2px 7px" }}>
                    {targetCommitForPush.short_id || targetCommitForPush.id.substring(0, 8)}
                  </span>
                  <span style={{ fontSize: "0.68rem", color: "var(--color-text-muted)" }}>
                    {new Date(targetCommitForPush.timestamp * 1000).toLocaleString()}
                  </span>
                </div>
                <div style={{ fontWeight: 500, fontSize: "0.78rem", lineHeight: 1.42, color: "var(--color-text-bright)", marginBottom: "4px" }}>
                  {targetCommitForPush.message}
                </div>
                <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)" }}>
                  Author: <span style={{ color: "var(--color-text-main)" }}>{targetCommitForPush.author}</span>
                </div>
              </div>

              {/* Remote & Branch Selection */}
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-bright)" }}>
                  Target Remote Branch:
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{
                    padding: "5px 9px",
                    background: "var(--bg-panel-secondary)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "6px",
                    fontSize: "0.73rem",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px"
                  }}>
                    <Globe size={12} style={{ color: "var(--accent-blue)" }} />
                    <span>origin /</span>
                  </div>
                  <select
                    className="dialog-input"
                    style={{ flex: 1, padding: "5px 9px", fontSize: "0.75rem", height: "30px" }}
                    value={pushTargetBranch}
                    onChange={(e) => setPushTargetBranch(e.target.value)}
                  >
                    {branchList.map(b => (
                      <option key={b} value={b}>{b} {b === currentBranch ? "(current)" : ""}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* List remaining unpushed commits preview if any */}
              {commitsRemainingLocal.length > 0 && (
                <div style={{
                  background: "var(--bg-app)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "6px",
                  padding: "7px 10px",
                  maxHeight: "105px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px"
                }}>
                  <span style={{ color: "var(--color-text-muted)", fontWeight: 600, fontSize: "0.65rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                    Commits that will stay local (not pushed):
                  </span>
                  {commitsRemainingLocal.map(c => (
                    <div key={c.id} style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-main)", fontSize: "0.7rem", lineHeight: 1.35 }}>
                      <span style={{ fontFamily: "var(--font-mono)", color: "var(--accent-purple-bright)", fontSize: "0.66rem", flexShrink: 0 }}>
                        {c.short_id || c.id.substring(0, 7)}
                      </span>
                      <span style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                        {c.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {isAlreadyRemote && (
                <div style={{
                  padding: "6px 9px",
                  background: "rgba(59, 130, 246, 0.1)",
                  border: "1px solid rgba(59, 130, 246, 0.3)",
                  borderRadius: "6px",
                  fontSize: "0.71rem",
                  color: "#60a5fa",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}>
                  <Globe size={13} />
                  <span>Notice: This commit already has a remote pointer pointing to it.</span>
                </div>
              )}

              {/* Action buttons */}
              <div className="dialog-actions" style={{ marginTop: "4px" }}>
                <button 
                  type="button" 
                  className="dialog-button secondary" 
                  style={{ height: "32px", padding: "0 13px", fontSize: "0.75rem" }}
                  onClick={() => {
                    setDialogType(null);
                    if (setTargetCommitForPush) setTargetCommitForPush(null);
                  }}
                  disabled={isPushingCommit}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="dialog-button primary"
                  style={{ height: "32px", padding: "0 14px", fontSize: "0.75rem", gap: "6px" }}
                  disabled={isPushingCommit || !pushTargetBranch}
                  onClick={() => {
                    if (handleExecutePushCommit && targetCommitForPush && pushTargetBranch) {
                      handleExecutePushCommit(targetCommitForPush.id, pushTargetBranch, "origin");
                    }
                  }}
                >
                  <ArrowUpCircle size={13} className={isPushingCommit ? "spin-icon" : ""} />
                  <span>{isPushingCommit ? "Pushing to Remote..." : `Push up to ${targetCommitForPush.short_id || targetCommitForPush.id.substring(0, 8)}`}</span>
                </button>
              </div>
            </div>
          );
        })()}


      </div>
    </div>
  );
};

export default React.memo(Dialogs);
