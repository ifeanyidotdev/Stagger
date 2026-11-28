import React, { useState } from 'react';
import { GitCommit, UserPlus, Users, Plus, X, Sparkles } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import type { GitFileStatus, CommitInfo, GitCliResult, ToastType } from '../../types/git';
import type { GlobalSettings } from '../../types/settings';
import { generateCommitMessage } from '../../services/aiService';

interface CommitBuilderProps {
  commitTitle: string;
  setCommitTitle: (val: string) => void;
  commitDesc: string;
  setCommitDesc: (val: string) => void;
  amendCommit: boolean;
  setAmendCommit: (val: boolean) => void;
  coAuthors: string[];
  setCoAuthors: (authors: string[]) => void;
  showCoAuthorInput: boolean;
  setShowCoAuthorInput: (show: boolean) => void;
  coAuthorInput: string;
  setCoAuthorInput: (val: string) => void;
  unstagedFiles: GitFileStatus[];
  stagedFiles: GitFileStatus[];
  handleCommit: () => void;
  commits?: CommitInfo[];
  repoPath?: string;
  globalSettings?: GlobalSettings | null;
  onOpenSettings?: () => void;
  addToast?: (type: ToastType, title: string, message: string) => void;
}

const CommitBuilder: React.FC<CommitBuilderProps> = ({
  commitTitle,
  setCommitTitle,
  commitDesc,
  setCommitDesc,
  amendCommit,
  setAmendCommit,
  coAuthors,
  setCoAuthors,
  showCoAuthorInput,
  setShowCoAuthorInput,
  coAuthorInput,
  setCoAuthorInput,
  unstagedFiles: _unstagedFiles,
  stagedFiles,
  handleCommit,
  commits = [],
  repoPath,
  globalSettings,
  onOpenSettings,
  addToast,
}) => {
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const isCommitReady = Boolean(commitTitle.trim() && (stagedFiles.length > 0 || amendCommit));

  const handleToggleAmend = (checked: boolean) => {
    setAmendCommit(checked);
    if (checked && commits && commits.length > 0) {
      const rawMsg = commits[0].message || "";
      const lines = rawMsg.split("\n");
      const title = lines[0] || "";
      const desc = lines.slice(1).join("\n").replace(/^\n+/, "");
      setCommitTitle(title);
      setCommitDesc(desc);
    }
  };

  const handleAddAuthor = () => {
    const val = coAuthorInput.trim().replace(/,/g, "");
    if (val && !coAuthors.includes(val)) {
      setCoAuthors([...coAuthors, val]);
    }
    setCoAuthorInput("");
  };

  const handleGenerateAICommit = async () => {
    if (!globalSettings) {
      if (addToast) {
        addToast(
          "warning",
          "AI Not Configured",
          "Please configure your Google Gemini or OpenAI API key in Settings."
        );
      }
      if (onOpenSettings) onOpenSettings();
      return;
    }

    const provider = globalSettings.ai_provider || "gemini";
    const hasKey =
      provider === "openai"
        ? Boolean(globalSettings.openai_api_key?.trim())
        : Boolean(globalSettings.gemini_api_key?.trim());

    if (!hasKey) {
      if (addToast) {
        addToast(
          "warning",
          "API Key Required",
          `Please provide a ${provider === "openai" ? "OpenAI" : "Google Gemini"} API key in Settings.`
        );
      }
      if (onOpenSettings) onOpenSettings();
      return;
    }

    if (stagedFiles.length === 0 && !amendCommit) {
      if (addToast) {
        addToast("info", "No Staged Changes", "Stage the files you want to commit first.");
      }
      return;
    }

    setIsGeneratingAI(true);
    try {
      let diffStat = "";
      let diffPatch = "";

      if (repoPath) {
        if (stagedFiles.length > 0) {
          const statRes = await invoke<GitCliResult>("run_git_cli_cmd", {
            repoPath,
            args: ["diff", "--cached", "--stat"],
          });
          if (statRes.exit_code === 0) {
            diffStat = statRes.stdout.trim();
          }

          const patchRes = await invoke<GitCliResult>("run_git_cli_cmd", {
            repoPath,
            args: ["diff", "--cached", "--diff-filter=d"],
          });
          if (patchRes.exit_code === 0) {
            diffPatch = patchRes.stdout.trim();
            if (diffPatch.length > 7000) {
              diffPatch = diffPatch.slice(0, 7000) + "\n... [diff truncated for brevity]";
            }
          }
        } else if (amendCommit && commits && commits.length > 0) {
          const statRes = await invoke<GitCliResult>("run_git_cli_cmd", {
            repoPath,
            args: ["show", "--stat", "--oneline", "HEAD"],
          });
          if (statRes.exit_code === 0) {
            diffStat = statRes.stdout.trim();
          }
        }
      }

      const result = await generateCommitMessage(globalSettings, {
        stagedFiles: stagedFiles.map(f => ({
          path: f.path,
          staged_status: f.staged_status,
        })),
        diffStat,
        diffPatch,
        amendMessage: amendCommit && commits && commits.length > 0 ? commits[0].message : undefined,
      });

      if (result.title) {
        setCommitTitle(result.title);
      }
      if (result.description) {
        setCommitDesc(result.description);
      }

      if (addToast) {
        addToast(
          "success",
          "Commit Message Generated",
          `Generated with ${provider === "openai" ? "OpenAI" : "Gemini"}`
        );
      }
    } catch (err: any) {
      console.error("AI commit message generation failed:", err);
      if (addToast) {
        addToast("error", "Generation Failed", err?.message || String(err));
      }
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="commit-builder">
      <div className="commit-inputs-wrapper">
        <input 
          className="commit-summary-input"
          value={commitTitle}
          onChange={(e) => setCommitTitle(e.target.value)}
          placeholder="Commit summary (e.g. feat: add branch switcher)"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoComplete="off"
        />
        <textarea 
          className="commit-desc-input"
          value={commitDesc}
          onChange={(e) => setCommitDesc(e.target.value)}
          placeholder="Add optional commit description..."
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoComplete="off"
        />
        
        {showCoAuthorInput && (
          <div className="coauthors-tag-bar">
            <div className="coauthors-header">
              <div className="coauthors-header-left">
                <Users size={12} className="coauthors-header-icon" />
                <span className="coauthors-label">Co-Authors</span>
                {coAuthors.length > 0 && (
                  <span className="coauthors-badge">{coAuthors.length}</span>
                )}
              </div>
              <button 
                type="button" 
                className="coauthors-close-btn"
                onClick={() => setShowCoAuthorInput(false)}
                title="Hide co-authors"
              >
                <X size={12} />
              </button>
            </div>

            <div className="coauthors-input-container">
              <div className="coauthors-chips-list">
                {coAuthors.map((author, index) => (
                  <div key={index} className="coauthor-chip">
                    <span className="coauthor-chip-name">{author}</span>
                    <button
                      type="button"
                      className="coauthor-chip-remove"
                      onClick={() => setCoAuthors(coAuthors.filter((_, i) => i !== index))}
                      title={`Remove ${author}`}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
                <input 
                  className="coauthor-tag-input"
                  value={coAuthorInput}
                  onChange={(e) => setCoAuthorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && coAuthorInput.trim()) {
                      e.preventDefault();
                      handleAddAuthor();
                    } else if (e.key === "Backspace" && !coAuthorInput && coAuthors.length > 0) {
                      setCoAuthors(coAuthors.slice(0, -1));
                    }
                  }}
                  placeholder={coAuthors.length === 0 ? "Name <email@example.com> or username..." : "Add another..."}
                  autoFocus={showCoAuthorInput && coAuthors.length === 0}
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  autoComplete="off"
                />
              </div>
              {coAuthorInput.trim() && (
                <button 
                  type="button" 
                  className="coauthor-add-btn"
                  onClick={handleAddAuthor}
                  title="Add co-author"
                >
                  <Plus size={11} />
                  <span>Add</span>
                </button>
              )}
            </div>

            <div className="coauthors-hint">
              <span>Press <kbd>Enter</kbd> or <kbd>,</kbd> to add</span>
              <span>•</span>
              <span>Appends standard <code>Co-authored-by: Name &lt;email&gt;</code> trailer</span>
            </div>
          </div>
        )}
      </div>

      <div className="commit-toolbar">
        <div className="commit-toolbar-left">
          <button 
            className={`coauthor-icon-btn ${showCoAuthorInput || coAuthors.length > 0 ? "active" : ""}`}
            onClick={() => setShowCoAuthorInput(!showCoAuthorInput)}
            title={coAuthors.length > 0 ? `Co-authors (${coAuthors.length}): ${coAuthors.join(', ')}` : "Add co-authors"}
            type="button"
          >
            <UserPlus size={14} />
            {coAuthors.length > 0 && <span className="coauthor-count-badge">{coAuthors.length}</span>}
          </button>

          <button
            type="button"
            className={`ai-commit-btn ${isGeneratingAI ? "generating" : ""}`}
            onClick={handleGenerateAICommit}
            disabled={isGeneratingAI || (stagedFiles.length === 0 && !amendCommit)}
            title={
              stagedFiles.length === 0 && !amendCommit
                ? "Stage changes first to generate commit message"
                : `Generate commit message with ${globalSettings?.ai_provider === 'openai' ? 'OpenAI' : 'Google Gemini'}`
            }
          >
            <Sparkles size={13} className={isGeneratingAI ? "spin-icon" : ""} />
            <span>{isGeneratingAI ? "Generating..." : "Generate with AI"}</span>
          </button>

          <label className="checkbox-label commit-amend-label">
            <input 
              type="checkbox" 
              checked={amendCommit}
              onChange={(e) => handleToggleAmend(e.target.checked)}
            />
            <span>Amend last commit</span>
          </label>
        </div>

        <button 
          className="smart-commit-btn"
          onClick={handleCommit}
          disabled={!isCommitReady}
        >
          <GitCommit size={15} />
          <span>
            {amendCommit 
              ? "Amend Commit" 
              : stagedFiles.length > 0 
                ? `Commit (${stagedFiles.length})` 
                : "Commit"}
          </span>
        </button>
      </div>
    </div>
  );
};

export default React.memo(CommitBuilder);
