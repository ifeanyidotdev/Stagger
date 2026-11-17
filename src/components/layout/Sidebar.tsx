import React, { useState, useRef, useEffect } from "react";
import {
  Layers,
  FolderPlus,
  MoreVertical,
  Plus,
  DownloadCloud,
  RefreshCcw,
  ArrowDown,
  Globe,
  ArrowUp,
  GitMerge,
  GitCommit,
  Trash2,
  GitBranch,
  Users,
  Archive,
  RefreshCw,
  GitPullRequest,
  ExternalLink,
  History,
} from "lucide-react";
import type { GitHubPR, StashEntry, BranchInfo } from "../../types/git";

interface SidebarProps {
  sidebarCollapsed: boolean;
  sidebarWidth: number;
  workspaces: string[];
  setDialogType: (type: any) => void;
  setDialogInput: (val: string) => void;
  isBranchListExpanded: boolean;
  setIsBranchListExpanded: (val: boolean) => void;
  isBranchOpsDropdownOpen: boolean;
  setIsBranchOpsDropdownOpen: (val: boolean) => void;
  handleGitFetch: (all: boolean) => void;
  isPullingRemote: boolean;
  handleGitPull: (mode?: "merge" | "rebase") => void;
  onOpenPullStrategy?: () => void;
  hasUpstream: boolean;
  handleGitPush: (publish: boolean) => void;
  isPushingRemote: boolean;
  upstreamBranchName: string | null;
  openMergeRebaseModal: (target?: string, mode?: "merge" | "rebase") => void;
  branchList: string[];
  currentBranch: string;
  handleDragOverBranch: (e: React.DragEvent) => void;
  handleDropOnBranch: (e: React.DragEvent) => void;
  startCheckoutBranch: (branch: string) => void;
  draggedCommitSha: string | null;
  startDeleteBranch: (branch: string) => void;
  hasRepo: boolean;
  isRemoteBranchListExpanded: boolean;
  setIsRemoteBranchListExpanded: (val: boolean) => void;
  remoteBranches: string[];
  isFetchingRemote: boolean;
  handleCheckoutRemoteBranch: (branch: string) => void;
  githubToken: string | null;
  remoteUrl: string | null;
  githubPRs: GitHubPR[];
  isStashListExpanded: boolean;
  setIsStashListExpanded: (val: boolean) => void;
  startPushStash: () => void;
  stashes: StashEntry[];
  selectedStashIndex: number | null;
  dialogType: string | null;
  openStashInspector: (index: number) => void;
  dropStash: (index: number) => void;
  isCollabActive: boolean;
  setIsCollabActive: (val: boolean) => void;
  unpushedCount: number;
  behindCount: number;
  allBranches: BranchInfo[];
  onOpenFolderPicker?: () => void;
  onOpenCreatePRModal?: (sourceBranch?: string) => void;
  activePRNumber?: number | null;
  onSelectPR?: (pr: GitHubPR) => void;
  onRefreshPRs?: () => void;
  isFetchingPRs?: boolean;
  hasHostingAuth?: boolean;
  prTerm?: string;
  onOpenBranchLogs?: (branch: string, isRemote?: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sidebarCollapsed,
  sidebarWidth,
  workspaces,
  onOpenFolderPicker,
  onOpenCreatePRModal,
  onOpenBranchLogs,
  activePRNumber,
  onSelectPR,
  onRefreshPRs,
  isFetchingPRs,
  hasHostingAuth,
  prTerm,
  setDialogType,
  setDialogInput,
  isBranchListExpanded,
  setIsBranchListExpanded,
  isBranchOpsDropdownOpen,
  setIsBranchOpsDropdownOpen,
  handleGitFetch,
  isPullingRemote,
  handleGitPull,
  onOpenPullStrategy,
  hasUpstream,
  handleGitPush,
  isPushingRemote,
  upstreamBranchName,
  openMergeRebaseModal,
  branchList,
  currentBranch,
  handleDragOverBranch,
  handleDropOnBranch,
  startCheckoutBranch,
  draggedCommitSha,
  startDeleteBranch,
  hasRepo,
  isRemoteBranchListExpanded,
  setIsRemoteBranchListExpanded,
  remoteBranches,
  isFetchingRemote,
  handleCheckoutRemoteBranch,
  githubToken,
  remoteUrl,
  githubPRs,
  isStashListExpanded,
  setIsStashListExpanded,
  startPushStash,
  stashes,
  selectedStashIndex,
  dialogType,
  openStashInspector,
  dropStash,
  isCollabActive,
  setIsCollabActive,
  unpushedCount,
  behindCount = 0,
  allBranches = [],
}) => {
  const branchOpsMenuRef = useRef<HTMLDivElement>(null);
  const branchOpsBtnRef = useRef<HTMLSpanElement>(null);
  const branchContextMenuRef = useRef<HTMLDivElement>(null);

  const [branchContextMenu, setBranchContextMenu] = useState<{
    x: number;
    y: number;
    branch: string;
    isRemote: boolean;
  } | null>(null);

  const [isPRListExpanded, setIsPRListExpanded] = useState(true);

  useEffect(() => {
    if (!branchContextMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        branchContextMenuRef.current &&
        !branchContextMenuRef.current.contains(e.target as Node)
      ) {
        setBranchContextMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [branchContextMenu]);

  useEffect(() => {
    if (!isBranchOpsDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        branchOpsMenuRef.current &&
        !branchOpsMenuRef.current.contains(e.target as Node) &&
        branchOpsBtnRef.current &&
        !branchOpsBtnRef.current.contains(e.target as Node)
      ) {
        setIsBranchOpsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isBranchOpsDropdownOpen, setIsBranchOpsDropdownOpen]);

  return (
    <div
      className={`sidebar ${sidebarCollapsed ? "collapsed" : ""}`}
      style={{ width: sidebarCollapsed ? 0 : `${sidebarWidth}px` }}
    >
      {/* Sidebar Content */}
      <div className="sidebar-content">
        {workspaces.length === 0 ? (
          <div className="sidebar-empty-state">
            <div className="sidebar-empty-icon-wrap">
              <Layers size={22} />
            </div>
            <span className="sidebar-empty-title">No Workspace</span>
            <span className="sidebar-empty-desc">
              Add a Git project to view branches and staging.
            </span>
            <button
              className="sync-button sync-button--primary"
              style={{ marginTop: "8px", width: "100%" }}
              type="button"
              onClick={
                onOpenFolderPicker ||
                (() => {
                  setDialogType("workspace-add");
                  setDialogInput("");
                })
              }
            >
              <FolderPlus size={14} />
              <span>Add Workspace</span>
            </button>
          </div>
        ) : (
          <>
            {/* Local Branches Section */}
            <div className="sidebar-section">
              <div
                className="section-title"
                onClick={() => setIsBranchListExpanded(!isBranchListExpanded)}
                style={{
                  cursor: "pointer",
                  userSelect: "none",
                  position: "relative",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <span
                    style={{
                      transform: isBranchListExpanded
                        ? "rotate(90deg)"
                        : "none",
                      transition: "transform 0.15s ease",
                      display: "inline-block",
                      fontSize: "0.6rem",
                    }}
                  >
                    ▶
                  </span>
                  <span>Local Branches</span>
                </div>
                <div
                  style={{ display: "flex", gap: "6px", alignItems: "center" }}
                >
                  <span
                    title="Fetch updates from origin"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      cursor: isFetchingRemote ? "wait" : "pointer",
                      padding: "2px",
                      color: isFetchingRemote
                        ? "var(--accent-purple-bright)"
                        : "inherit",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleGitFetch(false);
                    }}
                  >
                    <RefreshCw
                      size={13}
                      className={isFetchingRemote ? "spin-icon" : ""}
                    />
                  </span>
                  <span
                    ref={branchOpsBtnRef}
                    title="Git Operations & Sync Menu"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      cursor: "pointer",
                      padding: "2px",
                      borderRadius: "4px",
                      background: isBranchOpsDropdownOpen
                        ? "var(--bg-hover)"
                        : "transparent",
                      color: isBranchOpsDropdownOpen
                        ? "var(--color-text-bright)"
                        : "inherit",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsBranchOpsDropdownOpen(!isBranchOpsDropdownOpen);
                    }}
                  >
                    <MoreVertical size={14} />
                  </span>
                  <span
                    title="New Branch"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      cursor: "pointer",
                      padding: "2px",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDialogType("branch");
                      setDialogInput("");
                    }}
                  >
                    <Plus size={14} />
                  </span>
                </div>

                {/* SIDEBAR BRANCH & REMOTE OPERATIONS DROPDOWN MENU */}
                {isBranchOpsDropdownOpen && (
                  <div
                    ref={branchOpsMenuRef}
                    className="branch-ops-dropdown"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="dropdown-section-header">
                      GIT SYNC & REMOTE
                    </div>

                    <div
                      className="dropdown-menu-item"
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        handleGitFetch(false);
                      }}
                    >
                      <DownloadCloud
                        size={13}
                        style={{ color: "var(--accent-blue)" }}
                      />
                      <span>Fetch Origin</span>
                    </div>

                    <div
                      className="dropdown-menu-item"
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        handleGitFetch(true);
                      }}
                    >
                      <RefreshCcw
                        size={13}
                        style={{ color: "var(--accent-purple)" }}
                      />
                      <span>Refetch All Remote Branches</span>
                    </div>

                    <div
                      className={`dropdown-menu-item ${behindCount > 0 ? "highlight-warning" : ""}`}
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        handleGitPull("merge");
                      }}
                      title="Integrate remote changes with a merge commit (git pull --no-rebase)"
                    >
                      <GitMerge
                        size={13}
                        className={isPullingRemote ? "spin-icon" : ""}
                        style={{
                          color:
                            behindCount > 0
                              ? "#f59e0b"
                              : "var(--color-modified)",
                        }}
                      />
                      <span>
                        {behindCount > 0
                          ? `Pull & Merge (${behindCount} new)`
                          : "Pull & Merge from Origin"}
                      </span>
                    </div>

                    <div
                      className={`dropdown-menu-item ${behindCount > 0 ? "highlight-warning" : ""}`}
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        handleGitPull("rebase");
                      }}
                      title="Replay local commits on top of remote changes (git pull --rebase)"
                    >
                      <GitCommit
                        size={13}
                        className={isPullingRemote ? "spin-icon" : ""}
                        style={{
                          color:
                            behindCount > 0
                              ? "#f59e0b"
                              : "var(--accent-purple-bright)",
                        }}
                      />
                      <span>
                        {behindCount > 0
                          ? `Pull & Rebase (${behindCount} new)`
                          : "Pull & Rebase from Origin"}
                      </span>
                    </div>

                    {onOpenPullStrategy && (
                      <div
                        className="dropdown-menu-item"
                        onClick={() => {
                          setIsBranchOpsDropdownOpen(false);
                          onOpenPullStrategy();
                        }}
                        title="Open Pull Options modal to configure integration strategy"
                      >
                        <ArrowDown
                          size={13}
                          style={{ color: "var(--accent-purple)" }}
                        />
                        <span>Pull Options...</span>
                      </div>
                    )}

                    {!hasUpstream ? (
                      <div
                        className="dropdown-menu-item highlight"
                        onClick={() => {
                          setIsBranchOpsDropdownOpen(false);
                          handleGitPush(true);
                        }}
                      >
                        <Globe
                          size={13}
                          className={isPushingRemote ? "spin-icon" : ""}
                          style={{ color: "#61afef" }}
                        />
                        <span>Publish Branch to Origin</span>
                      </div>
                    ) : (
                      <div
                        className="dropdown-menu-item"
                        onClick={() => {
                          setIsBranchOpsDropdownOpen(false);
                          handleGitPush(false);
                        }}
                        style={{
                          opacity: behindCount > 0 ? 0.6 : 1,
                          cursor: behindCount > 0 ? "not-allowed" : "pointer",
                        }}
                        title={
                          behindCount > 0
                            ? `Push blocked: Origin is ahead by ${behindCount} commit(s)`
                            : `Push to ${upstreamBranchName || "Origin"}`
                        }
                      >
                        <ArrowUp
                          size={13}
                          className={isPushingRemote ? "spin-icon" : ""}
                          style={{
                            color:
                              behindCount > 0
                                ? "var(--color-conflict)"
                                : "var(--color-staged)",
                          }}
                        />
                        <span>
                          {behindCount > 0
                            ? `Push Blocked (Origin ahead by ${behindCount})`
                            : `Push to ${upstreamBranchName || "Origin"}`}
                        </span>
                      </div>
                    )}

                    <div className="dropdown-divider" />
                    <div className="dropdown-section-header">
                      BRANCH MANAGEMENT
                    </div>

                    <div
                      className="dropdown-menu-item"
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        onOpenCreatePRModal?.();
                      }}
                    >
                      <GitPullRequest
                        size={13}
                        style={{ color: "var(--accent-purple-bright)" }}
                      />
                      <span>Create Pull / Merge Request...</span>
                    </div>

                    <div
                      className="dropdown-menu-item"
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        openMergeRebaseModal();
                      }}
                    >
                      <GitMerge
                        size={13}
                        style={{ color: "var(--color-modified)" }}
                      />
                      <span>Merge / Rebase Branch...</span>
                    </div>

                    <div
                      className="dropdown-menu-item"
                      onClick={() => {
                        setIsBranchOpsDropdownOpen(false);
                        setDialogType("branch");
                        setDialogInput("");
                      }}
                    >
                      <Plus
                        size={13}
                        style={{ color: "var(--color-text-main)" }}
                      />
                      <span>Create New Branch...</span>
                    </div>
                  </div>
                )}
              </div>
              {isBranchListExpanded && (
                <div className="branch-list">
                  {(Array.isArray(branchList) ? branchList : []).map((bName) => {
                    const bInfo = allBranches.find(
                      (b) => !b.is_remote && b.name === bName,
                    );
                    const ahead = bInfo?.ahead ?? 0;
                    const behind = bInfo?.behind ?? 0;
                    return (
                      <div
                        key={bName}
                        className={`branch-item ${currentBranch === bName ? "active" : ""}`}
                        onDragOver={handleDragOverBranch}
                        onDrop={handleDropOnBranch}
                        onClick={() => {
                          if (currentBranch === bName) {
                            onOpenBranchLogs?.(bName, false);
                          } else {
                            startCheckoutBranch(bName);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setBranchContextMenu({
                            x: Math.min(e.clientX, window.innerWidth - 220),
                            y: Math.min(e.clientY, window.innerHeight - 200),
                            branch: bName,
                            isRemote: false,
                          });
                        }}
                        style={{
                          border: draggedCommitSha
                            ? "1px dashed var(--color-conflict)"
                            : "1px solid transparent",
                        }}
                      >
                        <GitBranch size={14} />
                        <span
                          style={{
                            flex: 1,
                            textOverflow: "ellipsis",
                            overflow: "hidden",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {bName}
                        </span>

                        {(ahead > 0 || behind > 0) && (
                          <div
                            className="branch-sync-pills"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {behind > 0 && (
                              <span
                                className="branch-sync-pill behind"
                                title={`Origin is ahead by ${behind} commit(s)`}
                              >
                                <ArrowDown size={10} />
                                <span>{behind}</span>
                              </span>
                            )}
                            {ahead > 0 && (
                              <span
                                className="branch-sync-pill ahead"
                                title={`${ahead} unpushed commit(s)`}
                              >
                                <ArrowUp size={10} />
                                <span>{ahead}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {currentBranch === bName ? (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              marginLeft: "auto",
                            }}
                          >
                            <span
                              className="branch-tick"
                              title="Focused Branch"
                            >
                              ✓
                            </span>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenBranchLogs?.(bName, false);
                              }}
                              title={`View Branch Logs for '${bName}'`}
                            >
                              <History
                                size={12}
                                style={{ color: "var(--accent-purple-bright)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCreatePRModal?.(bName);
                              }}
                              title={`Create Pull / Merge Request from '${bName}'`}
                            >
                              <GitPullRequest
                                size={12}
                                style={{ color: "var(--accent-purple-bright)" }}
                              />
                            </button>
                          </div>
                        ) : draggedCommitSha ? (
                          <span
                            style={{
                              marginLeft: "auto",
                              fontSize: "0.65rem",
                              color: "var(--color-conflict)",
                            }}
                          >
                            Merge Drop
                          </span>
                        ) : (
                          <div
                            className="branch-item-actions"
                            style={{
                              display: "flex",
                              gap: "4px",
                              alignItems: "center",
                              marginLeft:
                                ahead > 0 || behind > 0 ? "4px" : "auto",
                            }}
                          >
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenBranchLogs?.(bName, false);
                              }}
                              title={`View Branch Logs for '${bName}'`}
                            >
                              <History
                                size={12}
                                style={{ color: "var(--accent-purple-bright)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCreatePRModal?.(bName);
                              }}
                              title={`Create Pull / Merge Request from '${bName}'`}
                            >
                              <GitPullRequest
                                size={12}
                                style={{ color: "var(--accent-purple-bright)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                openMergeRebaseModal(bName, "merge");
                              }}
                              title={`Merge '${bName}' into '${currentBranch}'`}
                            >
                              <GitMerge
                                size={12}
                                style={{ color: "var(--color-modified)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                startDeleteBranch(bName);
                              }}
                              title="Delete Branch"
                            >
                              <Trash2
                                size={12}
                                style={{
                                  color: "var(--color-deleted)",
                                  opacity: 0.7,
                                }}
                              />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Remote Branches Section */}
            {hasRepo && (
              <div className="sidebar-section">
                <div
                  className="section-title"
                  onClick={() =>
                    setIsRemoteBranchListExpanded(!isRemoteBranchListExpanded)
                  }
                  style={{ cursor: "pointer", userSelect: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span
                      style={{
                        transform: isRemoteBranchListExpanded
                          ? "rotate(90deg)"
                          : "none",
                        transition: "transform 0.15s ease",
                        display: "inline-block",
                        fontSize: "0.6rem",
                      }}
                    >
                      ▶
                    </span>
                    <span>Remote Branches ({remoteBranches.length})</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    <span
                      title="Refetch All Remote Branches (git fetch --all --prune)"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        cursor: "pointer",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGitFetch(true);
                      }}
                    >
                      <RefreshCcw
                        size={13}
                        className={isFetchingRemote ? "spin-icon" : ""}
                      />
                    </span>
                  </div>
                </div>
                {isRemoteBranchListExpanded && (
                  <div className="branch-list">
                    {remoteBranches.length === 0 ? (
                      <span
                        style={{
                          fontSize: "0.73rem",
                          color: "var(--color-text-dark)",
                          padding: "4px 8px",
                        }}
                      >
                        No remote branches fetched
                      </span>
                    ) : (
                      (Array.isArray(remoteBranches) ? remoteBranches : []).map((rName) => (
                        <div
                          key={rName}
                          className="branch-item remote-branch-item"
                          onClick={() => handleCheckoutRemoteBranch(rName)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setBranchContextMenu({
                              x: Math.min(e.clientX, window.innerWidth - 220),
                              y: Math.min(e.clientY, window.innerHeight - 200),
                              branch: rName,
                              isRemote: true,
                            });
                          }}
                          title={`Click to checkout local branch tracking ${rName}`}
                        >
                          <Globe
                            size={13}
                            style={{
                              color: "var(--accent-blue)",
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              flex: 1,
                              textOverflow: "ellipsis",
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {rName}
                          </span>
                          <div
                            className="branch-item-actions"
                            style={{
                              display: "flex",
                              gap: "4px",
                              alignItems: "center",
                              marginLeft: "auto",
                            }}
                          >
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenBranchLogs?.(rName, true);
                              }}
                              title={`View Branch Logs for '${rName}'`}
                            >
                              <History
                                size={12}
                                style={{ color: "var(--accent-blue)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                openMergeRebaseModal(rName, "merge");
                              }}
                              title={`Merge '${rName}' into '${currentBranch}'`}
                            >
                              <GitMerge
                                size={12}
                                style={{ color: "var(--color-modified)" }}
                              />
                            </button>
                            <button
                              className="branch-action-icon-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                openMergeRebaseModal(rName, "rebase");
                              }}
                              title={`Rebase '${currentBranch}' onto '${rName}'`}
                            >
                              <GitCommit
                                size={12}
                                style={{ color: "var(--accent-purple-bright)" }}
                              />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Pull Requests Section */}
            {(hasHostingAuth || (githubToken && remoteUrl)) && (
              <div className="sidebar-section">
                <div
                  className="section-title"
                  onClick={() => setIsPRListExpanded(!isPRListExpanded)}
                  style={{ cursor: "pointer", userSelect: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span
                      style={{
                        transform: isPRListExpanded ? "rotate(90deg)" : "none",
                        transition: "transform 0.15s ease",
                        display: "inline-block",
                        fontSize: "0.6rem",
                      }}
                    >
                      ▶
                    </span>
                    <span>
                      {prTerm ? `${prTerm}s` : "Pull Requests"}{" "}
                      ({Array.isArray(githubPRs) ? githubPRs.length : 0})
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    {onRefreshPRs && (
                      <span
                        title={`Refresh ${prTerm ? `${prTerm}s` : "Pull Requests"}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRefreshPRs();
                        }}
                      >
                        <RefreshCcw
                          size={13}
                          className={isFetchingPRs ? "spin-icon" : ""}
                        />
                      </span>
                    )}

                    {onOpenCreatePRModal && (
                      <span
                        title={`Create ${prTerm || "Pull Request"}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCreatePRModal();
                        }}
                      >
                        <Plus size={14} />
                      </span>
                    )}
                  </div>
                </div>

                {isPRListExpanded && (
                  <div className="branch-list pr-branch-list">
                    {(!Array.isArray(githubPRs) || githubPRs.length === 0) ? (
                      <span
                        style={{
                          fontSize: "0.73rem",
                          color: "var(--color-text-dark)",
                          padding: "4px 8px",
                        }}
                      >
                        No active {prTerm ? `${prTerm.toLowerCase()}s` : "pull requests"}
                      </span>
                    ) : (
                      githubPRs.map((pr) => {
                        const isActive = activePRNumber === pr.number;
                        return (
                          <div
                            key={pr.number}
                            className={`branch-item ${isActive ? "active pr-active-sidebar-item" : ""}`}
                            style={{
                              fontSize: "0.75rem",
                              padding: "4px 8px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              cursor: "pointer",
                              borderRadius: "6px",
                            }}
                            onClick={() => onSelectPR?.(pr)}
                            title={`Click to review #${pr.number} ${pr.title} in workspace`}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                overflow: "hidden",
                                flex: 1,
                                minWidth: 0,
                                gap: "6px",
                              }}
                            >
                              <GitPullRequest
                                size={12}
                                style={{
                                  color: isActive
                                    ? "var(--accent-purple-bright)"
                                    : "var(--accent-purple)",
                                  flexShrink: 0,
                                }}
                              />
                              <span
                                style={{
                                  textOverflow: "ellipsis",
                                  overflow: "hidden",
                                  whiteSpace: "nowrap",
                                  color: isActive ? "var(--color-text-bright)" : undefined,
                                  fontWeight: isActive ? 600 : 400,
                                }}
                              >
                                #{pr.number} {pr.title}
                              </span>
                            </div>

                            <a
                              href={pr.html_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="Open in web browser"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                color: "var(--color-text-muted)",
                                marginLeft: "4px",
                                flexShrink: 0,
                                padding: "2px",
                              }}
                            >
                              <ExternalLink size={10} />
                            </a>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Stash section */}
            {hasRepo && (
              <div className="sidebar-section">
                <div
                  className="section-title"
                  onClick={() => setIsStashListExpanded(!isStashListExpanded)}
                  style={{ cursor: "pointer", userSelect: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span
                      style={{
                        transform: isStashListExpanded
                          ? "rotate(90deg)"
                          : "none",
                        transition: "transform 0.15s ease",
                        display: "inline-block",
                        fontSize: "0.6rem",
                      }}
                    >
                      ▶
                    </span>
                    <span>Stashes</span>
                  </div>
                  <Plus
                    size={14}
                    style={{ cursor: "pointer" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      startPushStash();
                    }}
                  />
                </div>
                {isStashListExpanded && (
                  <div className="branch-list">
                    {(Array.isArray(stashes) ? stashes : []).map((stash) => {
                      return (
                        <div
                          key={stash.originalIndex}
                          className={`branch-item ${selectedStashIndex === stash.originalIndex && dialogType === "stash-inspector" ? "active" : ""}`}
                          onClick={() =>
                            openStashInspector(stash.originalIndex)
                          }
                        >
                          <Archive size={14} />
                          <span>{stash.displayTitle}</span>
                          <button
                            className="branch-action-icon-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              dropStash(stash.originalIndex);
                            }}
                            title="Delete Stash"
                            type="button"
                          >
                            <Trash2
                              size={12}
                              style={{
                                color: "var(--color-deleted)",
                                opacity: 0.7,
                              }}
                            />
                          </button>
                        </div>
                      );
                    })}
                    {(!Array.isArray(stashes) || stashes.length === 0) && (
                      <div
                        className="branch-item"
                        style={{
                          color: "var(--color-text-muted)",
                          cursor: "default",
                        }}
                      >
                        <span style={{ fontSize: "0.75rem" }}>No stashes</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Live Collaboration Control */}
            <div className="sidebar-section">
              <div className="section-title">
                <span>Collaboration</span>
              </div>
              <button
                className={`collab-toggle-btn ${isCollabActive ? "active" : ""}`}
                onClick={() => setIsCollabActive(!isCollabActive)}
              >
                <Users
                  size={14}
                  style={{
                    color: isCollabActive ? "var(--color-conflict)" : "inherit",
                  }}
                />
                <span>
                  {isCollabActive ? "Session Room Active" : "Go Multiplayer"}
                </span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Sidebar Footer */}
      {workspaces.length > 0 && hasRepo && (
        <div className="sidebar-footer">
          <div
            style={{ display: "flex", flexDirection: "column", width: "100%" }}
          >
            {!hasUpstream ? (
              <button
                className="sync-button sync-button--primary"
                onClick={() => handleGitPush(true)}
                disabled={isPushingRemote}
                title="Publish branch to remote origin"
              >
                <Globe
                  size={14}
                  className={isPushingRemote ? "spin-icon" : ""}
                />
                <span>
                  {isPushingRemote ? "Publishing..." : "Publish Branch"}
                </span>
              </button>
            ) : behindCount > 0 ? (
              <button
                className="sync-button sync-button--primary"
                onClick={() =>
                  onOpenPullStrategy
                    ? onOpenPullStrategy()
                    : handleGitPull("merge")
                }
                disabled={isPullingRemote}
                title={`Pull ${behindCount} commit(s) from origin (choose Rebase or Merge)`}
              >
                <ArrowDown
                  size={14}
                  className={isPullingRemote ? "spin-icon" : ""}
                />
                <span>
                  {isPullingRemote
                    ? "Pulling..."
                    : `Pull Origin (${behindCount})`}
                </span>
              </button>
            ) : unpushedCount > 0 ? (
              <button
                className="sync-button sync-button--primary"
                onClick={() => handleGitPush(false)}
                disabled={isPushingRemote}
                title={`Push ${unpushedCount} local commit(s) to origin`}
              >
                <ArrowUp
                  size={14}
                  className={isPushingRemote ? "spin-icon" : ""}
                />
                <span>
                  {isPushingRemote
                    ? "Pushing..."
                    : `Push Origin (${unpushedCount})`}
                </span>
              </button>
            ) : (
              <button
                className="sync-button sync-button--secondary"
                onClick={() => handleGitFetch(false)}
                disabled={isFetchingRemote}
                title="Branch is in sync with origin. Click to fetch remote updates."
              >
                <RefreshCw
                  size={14}
                  className={isFetchingRemote ? "spin-icon" : ""}
                />
                <span>{isFetchingRemote ? "Fetching..." : "Fetch Origin"}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Branch Context Menu (Triggered by Right-Clicking Any Branch) */}
      {branchContextMenu && (
        <div
          ref={branchContextMenuRef}
          className="branch-ops-dropdown"
          style={{
            position: "fixed",
            top: branchContextMenu.y,
            left: branchContextMenu.x,
            zIndex: 9999,
            minWidth: "220px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
            background: "var(--bg-panel-secondary)",
            border: "1px solid var(--border-color)",
            borderRadius: "8px",
            padding: "4px",
          }}
        >
          <div
            className="dropdown-section-header"
            style={{
              textOverflow: "ellipsis",
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            BRANCH: {branchContextMenu.branch}
          </div>

          <div
            className="dropdown-menu-item"
            onClick={() => {
              const b = branchContextMenu.branch;
              const isR = branchContextMenu.isRemote;
              setBranchContextMenu(null);
              onOpenBranchLogs?.(b, isR);
            }}
          >
            <History
              size={13}
              style={{ color: "var(--accent-purple-bright)" }}
            />
            <span>View Branch Logs...</span>
          </div>

          {!branchContextMenu.isRemote && (
            <div
              className="dropdown-menu-item"
              onClick={() => {
                const b = branchContextMenu.branch;
                setBranchContextMenu(null);
                onOpenCreatePRModal?.(b);
              }}
            >
              <GitPullRequest
                size={13}
                style={{ color: "var(--accent-purple-bright)" }}
              />
              <span>Create Pull / Merge Request...</span>
            </div>
          )}

          {branchContextMenu.branch !== currentBranch && (
            <div
              className="dropdown-menu-item"
              onClick={() => {
                const b = branchContextMenu.branch;
                setBranchContextMenu(null);
                if (branchContextMenu.isRemote) {
                  handleCheckoutRemoteBranch(b);
                } else {
                  startCheckoutBranch(b);
                }
              }}
            >
              <GitBranch size={13} style={{ color: "var(--color-staged)" }} />
              <span>Checkout '{branchContextMenu.branch}'</span>
            </div>
          )}

          <div
            className="dropdown-menu-item"
            onClick={() => {
              const b = branchContextMenu.branch;
              setBranchContextMenu(null);
              openMergeRebaseModal(b === currentBranch ? "" : b, "merge");
            }}
          >
            <GitMerge size={13} style={{ color: "var(--color-modified)" }} />
            <span>
              {branchContextMenu.branch === currentBranch
                ? `Merge into '${currentBranch}'...`
                : `Merge '${branchContextMenu.branch}' into '${currentBranch}'...`}
            </span>
          </div>

          <div
            className="dropdown-menu-item"
            onClick={() => {
              const b = branchContextMenu.branch;
              setBranchContextMenu(null);
              openMergeRebaseModal(b === currentBranch ? "" : b, "rebase");
            }}
          >
            <GitCommit
              size={13}
              style={{ color: "var(--accent-purple-bright)" }}
            />
            <span>
              {branchContextMenu.branch === currentBranch
                ? `Rebase '${currentBranch}' onto...`
                : `Rebase '${currentBranch}' onto '${branchContextMenu.branch}'...`}
            </span>
          </div>

          {!branchContextMenu.isRemote &&
            branchContextMenu.branch !== currentBranch && (
              <>
                <div className="dropdown-divider" />
                <div
                  className="dropdown-menu-item"
                  onClick={() => {
                    const b = branchContextMenu.branch;
                    setBranchContextMenu(null);
                    startDeleteBranch(b);
                  }}
                  style={{ color: "var(--color-deleted)" }}
                >
                  <Trash2 size={13} style={{ color: "var(--color-deleted)" }} />
                  <span>Delete Branch</span>
                </div>
              </>
            )}
        </div>
      )}
    </div>
  );
};

export default React.memo(Sidebar);
