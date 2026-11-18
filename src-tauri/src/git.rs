use serde::{Deserialize, Serialize};
use std::process::Command;
use std::path::Path;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GitFileStatus {
    pub path: String,
    pub staged_status: Option<String>,
    pub unstaged_status: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GitStatusResult {
    pub files: Vec<GitFileStatus>,
    pub current_branch: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CommitInfo {
    pub id: String,
    pub short_id: String,
    pub author: String,
    pub email: String,
    pub timestamp: i64,
    pub message: String,
    pub parents: Vec<String>,
    pub branches: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DiffLine {
    pub origin: char,
    pub content: String,
    pub old_line_no: Option<u32>,
    pub new_line_no: Option<u32>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DiffHunk {
    pub old_start: u32,
    pub old_lines: u32,
    pub new_start: u32,
    pub new_lines: u32,
    pub header: String,
    pub lines: Vec<DiffLine>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DiffInfo {
    pub hunks: Vec<DiffHunk>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GitCliResult {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct BranchInfo {
    pub name: String,
    pub is_remote: bool,
    pub upstream: Option<String>,
}

pub fn parse_file_status(status: git2::Status) -> (Option<String>, Option<String>) {
    let mut staged = None;
    let mut unstaged = None;

    if status.is_conflicted() {
        return (Some("Conflict".to_string()), Some("Conflict".to_string()));
    }

    if status.is_index_new() {
        staged = Some("Added".to_string());
    } else if status.is_index_modified() {
        staged = Some("Modified".to_string());
    } else if status.is_index_deleted() {
        staged = Some("Deleted".to_string());
    } else if status.is_index_renamed() {
        staged = Some("Renamed".to_string());
    } else if status.is_index_typechange() {
        staged = Some("Typechange".to_string());
    }

    if status.is_wt_new() {
        unstaged = Some("Untracked".to_string());
    } else if status.is_wt_modified() {
        unstaged = Some("Modified".to_string());
    } else if status.is_wt_deleted() {
        unstaged = Some("Deleted".to_string());
    } else if status.is_wt_renamed() {
        unstaged = Some("Renamed".to_string());
    } else if status.is_wt_typechange() {
        unstaged = Some("Typechange".to_string());
    }

    (staged, unstaged)
}

pub fn get_git_status_impl(repo_path: &str) -> Result<GitStatusResult, String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    
    let current_branch = match repo.find_reference("HEAD") {
        Ok(head_ref) => {
            if let Some(target) = head_ref.symbolic_target() {
                target.strip_prefix("refs/heads/").unwrap_or(target).to_string()
            } else {
                "HEAD".to_string()
            }
        }
        Err(_) => match repo.head() {
            Ok(head) => head.shorthand().unwrap_or("HEAD").to_string(),
            Err(_) => "Main".to_string(),
        }
    };

    // Apply global gitignore if configured
    if let Ok(settings) = crate::settings::get_global_settings_impl() {
        if let Some(ref ignore_path) = settings.global_gitignore_path {
            if !ignore_path.trim().is_empty() {
                let resolved = crate::settings::expand_tilde(ignore_path.trim());
                if resolved.exists() {
                    if let Ok(content) = std::fs::read_to_string(&resolved) {
                        for line in content.lines() {
                            let trimmed = line.trim();
                            if !trimmed.is_empty() && !trimmed.starts_with('#') {
                                let _ = repo.add_ignore_rule(trimmed);
                            }
                        }
                    }
                }
            }
        }
    }

    let mut status_options = git2::StatusOptions::new();
    status_options.include_untracked(true);
    status_options.recurse_untracked_dirs(true);

    let statuses = repo.statuses(Some(&mut status_options))
        .map_err(|e| format!("Failed to get repository status: {}", e))?;

    let mut files = Vec::new();
    for entry in statuses.iter() {
        let path = entry.path().unwrap_or("").to_string();
        let (staged_status, unstaged_status) = parse_file_status(entry.status());
        if staged_status.is_some() || unstaged_status.is_some() {
            files.push(GitFileStatus {
                path,
                staged_status,
                unstaged_status,
            });
        }
    }

    Ok(GitStatusResult { files, current_branch })
}

pub fn get_git_log_impl(repo_path: &str, limit: Option<usize>) -> Result<Vec<CommitInfo>, String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;

    let mut revwalk = repo.revwalk()
        .map_err(|e| format!("Failed to initialize revwalk: {}", e))?;
    
    // Push all references (heads, remotes, tags, stashes) and HEAD
    revwalk.push_glob("refs/*").ok();
    revwalk.push_head().ok();

    // Include stashes in revwalk
    if let Ok(reflog) = repo.reflog("refs/stash") {
        for entry in reflog.iter() {
            revwalk.push(entry.id_new()).ok();
        }
    }

    revwalk.set_sorting(git2::Sort::TOPOLOGICAL | git2::Sort::TIME).ok();

    let mut commit_branches: std::collections::HashMap<String, Vec<String>> = std::collections::HashMap::new();

    // Map all references (local branches, remote branches, tags)
    if let Ok(references) = repo.references() {
        for reference_res in references {
            if let Ok(reference) = reference_res {
                if let (Some(name), Some(target)) = (reference.name(), reference.target()) {
                    let clean_name = if name.starts_with("refs/heads/") {
                        name.strip_prefix("refs/heads/").unwrap_or(name).to_string()
                    } else if name.starts_with("refs/remotes/") {
                        name.strip_prefix("refs/remotes/").unwrap_or(name).to_string()
                    } else if name.starts_with("refs/tags/") {
                        format!("tag: {}", name.strip_prefix("refs/tags/").unwrap_or(name))
                    } else if name.starts_with("refs/stash") {
                        "stash".to_string()
                    } else {
                        name.to_string()
                    };

                    if clean_name != "HEAD" && !clean_name.starts_with("HEAD ") && !clean_name.contains("detached") {
                        let entries = commit_branches.entry(target.to_string()).or_default();
                        if !entries.contains(&clean_name) {
                            entries.push(clean_name);
                        }
                    }
                }
            }
        }
    }

    // Map stashes with indices (stash@{0}, stash@{1}, etc.)
    if let Ok(reflog) = repo.reflog("refs/stash") {
        for (i, entry) in reflog.iter().enumerate() {
            let target = entry.id_new().to_string();
            let label = format!("stash@{{{}}}", i);
            let entries = commit_branches.entry(target).or_default();
            if !entries.contains(&label) {
                entries.push(label);
            }
        }
    }

    let mut commits = Vec::new();
    let max_commits = limit.unwrap_or(2000);

    for oid_res in revwalk {
        if commits.len() >= max_commits {
            break;
        }

        if let Ok(oid) = oid_res {
            if let Ok(commit) = repo.find_commit(oid) {
                let id = commit.id().to_string();
                let short_id = commit.id().to_string()[..7].to_string();
                let author = commit.author().name().unwrap_or("Unknown").to_string();
                let email = commit.author().email().unwrap_or("").to_string();
                let timestamp = commit.time().seconds();
                let message = commit.message().unwrap_or("").trim().to_string();

                let mut parents = Vec::new();
                for parent in commit.parents() {
                    parents.push(parent.id().to_string());
                }

                let branches = commit_branches.get(&id).cloned().unwrap_or_default();

                commits.push(CommitInfo {
                    id,
                    short_id,
                    author,
                    email,
                    timestamp,
                    message,
                    parents,
                    branches,
                });
            }
        }
    }

    Ok(commits)
}

pub fn get_file_diff_impl(repo_path: &str, file_path: &str, staged: bool) -> Result<DiffInfo, String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;

    let mut diff_opts = git2::DiffOptions::new();
    diff_opts.pathspec(file_path);
    diff_opts.disable_pathspec_match(false);

    let diff = if staged {
        let head_tree = match repo.head() {
            Ok(head) => Some(head.peel_to_tree().map_err(|e| format!("Failed to get HEAD tree: {}", e))?),
            Err(_) => None,
        };
        let index = repo.index().map_err(|e| format!("Failed to get index: {}", e))?;
        repo.diff_tree_to_index(head_tree.as_ref(), Some(&index), Some(&mut diff_opts))
            .map_err(|e| format!("Failed to generate staged diff: {}", e))?
    } else {
        let index = repo.index().ok();
        repo.diff_index_to_workdir(index.as_ref(), Some(&mut diff_opts))
            .map_err(|e| format!("Failed to generate unstaged diff: {}", e))?
    };

    let mut hunks = Vec::new();
    let mut current_hunk: Option<DiffHunk> = None;

    diff.print(git2::DiffFormat::Patch, |_delta, hunk, line| {
        let origin = line.origin();
        if origin == 'H' {
            if let Some(h) = current_hunk.take() {
                hunks.push(h);
            }
            
            let (header, old_start, old_lines, new_start, new_lines) = if let Some(ref h) = hunk {
                let header_str = std::str::from_utf8(h.header())
                    .unwrap_or("")
                    .trim_end()
                    .to_string();
                (header_str, h.old_start(), h.old_lines(), h.new_start(), h.new_lines())
            } else {
                ("".to_string(), 0, 0, 0, 0)
            };

            current_hunk = Some(DiffHunk {
                old_start,
                old_lines,
                new_start,
                new_lines,
                header,
                lines: Vec::new(),
            });
        } else if let Some(ref mut h) = current_hunk {
            let content = std::str::from_utf8(line.content())
                .unwrap_or("")
                .to_string();

            h.lines.push(DiffLine {
                origin,
                content,
                old_line_no: line.old_lineno(),
                new_line_no: line.new_lineno(),
            });
        }
        true
    })
    .map_err(|e| format!("Error printing diff: {}", e))?;

    if let Some(h) = current_hunk {
        hunks.push(h);
    }

    Ok(DiffInfo { hunks })
}

pub fn stage_file_impl(repo_path: &str, file_path: &str) -> Result<(), String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    let mut index = repo.index().map_err(|e| format!("Failed to open index: {}", e))?;
    
    index.add_path(Path::new(file_path))
        .map_err(|e| format!("Failed to add file to index: {}", e))?;
    index.write().map_err(|e| format!("Failed to write index: {}", e))?;
    Ok(())
}

pub fn unstage_file_impl(repo_path: &str, file_path: &str) -> Result<(), String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    
    let head = repo.head().ok();
    if let Some(head_ref) = head {
        let commit = head_ref.peel_to_commit().map_err(|e| format!("HEAD is not a commit: {}", e))?;
        let obj = commit.into_object();
        repo.reset_default(Some(&obj), vec![file_path])
            .map_err(|e| format!("Failed to unstage file: {}", e))?;
    } else {
        let mut index = repo.index().map_err(|e| format!("Failed to open index: {}", e))?;
        index.remove_path(Path::new(file_path))
            .map_err(|e| format!("Failed to remove file from index: {}", e))?;
        index.write().map_err(|e| format!("Failed to write index: {}", e))?;
    }
    Ok(())
}

pub fn apply_patch_to_index_impl(repo_path: &str, patch_content: &str) -> Result<GitCliResult, String> {
    use std::io::Write;
    use std::process::Stdio;
    
    let mut child = Command::new("git")
        .args(&["apply", "--cached", "-"])
        .current_dir(Path::new(repo_path))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn git apply: {}", e))?;

    {
        let stdin = child.stdin.as_mut().ok_or("Failed to open stdin")?;
        stdin.write_all(patch_content.as_bytes())
            .map_err(|e| format!("Failed to write patch to stdin: {}", e))?;
    }

    let output = child.wait_with_output()
        .map_err(|e| format!("Failed to wait for git apply: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    let exit_code = output.status.code().unwrap_or(-1);

    Ok(GitCliResult {
        stdout,
        stderr,
        exit_code,
    })
}

pub fn run_git_cli_cmd_impl(repo_path: &str, args: &[String]) -> Result<GitCliResult, String> {
    let output = Command::new("git")
        .args(args)
        .current_dir(Path::new(repo_path))
        .output()
        .map_err(|e| format!("Failed to execute Git CLI: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    let exit_code = output.status.code().unwrap_or(-1);

    Ok(GitCliResult {
        stdout,
        stderr,
        exit_code,
    })
}

pub fn get_branches_impl(repo_path: &str) -> Result<Vec<String>, String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    let branches = match repo.branches(Some(git2::BranchType::Local)) {
        Ok(b) => b,
        Err(_) => return Ok(Vec::new()),
    };
    let mut branch_names = Vec::new();
    for branch_res in branches {
        if let Ok((branch, _)) = branch_res {
            if let Ok(Some(name)) = branch.name() {
                if name != "HEAD" && !name.starts_with("HEAD ") && !name.contains("detached") {
                    branch_names.push(name.to_string());
                }
            }
        }
    }
    Ok(branch_names)
}

pub fn get_all_branches_impl(repo_path: &str) -> Result<Vec<BranchInfo>, String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;

    let mut result = Vec::new();

    if let Ok(branches) = repo.branches(Some(git2::BranchType::Local)) {
        for branch_res in branches {
            if let Ok((branch, _)) = branch_res {
                if let Ok(Some(name)) = branch.name() {
                    if name != "HEAD" && !name.starts_with("HEAD ") && !name.contains("detached") {
                        let upstream_name = branch.upstream().ok()
                            .and_then(|u| u.name().ok().flatten().map(|s| s.to_string()));
                        
                        result.push(BranchInfo {
                            name: name.to_string(),
                            is_remote: false,
                            upstream: upstream_name,
                        });
                    }
                }
            }
        }
    }

    if let Ok(branches) = repo.branches(Some(git2::BranchType::Remote)) {
        for branch_res in branches {
            if let Ok((branch, _)) = branch_res {
                if let Ok(Some(name)) = branch.name() {
                    if !name.ends_with("/HEAD") {
                        result.push(BranchInfo {
                            name: name.to_string(),
                            is_remote: true,
                            upstream: None,
                        });
                    }
                }
            }
        }
    }

    Ok(result)
}

pub fn stage_files_impl(repo_path: &str, file_paths: Vec<String>) -> Result<(), String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    let mut index = repo.index().map_err(|e| format!("Failed to open index: {}", e))?;
    
    let workdir = repo.workdir().ok_or("Failed to get repository working directory")?;
    for file_path in file_paths {
        let full_path = workdir.join(&file_path);
        if full_path.exists() {
            index.add_path(Path::new(&file_path))
                .map_err(|e| format!("Failed to add file {} to index: {}", file_path, e))?;
        } else {
            index.remove_path(Path::new(&file_path))
                .map_err(|e| format!("Failed to remove file {} from index: {}", file_path, e))?;
        }
    }
    index.write().map_err(|e| format!("Failed to write index: {}", e))?;
    Ok(())
}

pub fn unstage_files_impl(repo_path: &str, file_paths: Vec<String>) -> Result<(), String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    
    let head = repo.head().ok();
    if let Some(head_ref) = head {
        let commit = head_ref.peel_to_commit().map_err(|e| format!("HEAD is not a commit: {}", e))?;
        let obj = commit.into_object();
        repo.reset_default(Some(&obj), file_paths)
            .map_err(|e| format!("Failed to unstage files: {}", e))?;
    } else {
        let mut index = repo.index().map_err(|e| format!("Failed to open index: {}", e))?;
        for file_path in file_paths {
            index.remove_path(Path::new(&file_path))
                .map_err(|e| format!("Failed to remove file {} from index: {}", file_path, e))?;
        }
        index.write().map_err(|e| format!("Failed to write index: {}", e))?;
    }
    Ok(())
}

pub fn discard_file_changes_impl(repo_path: &str, file_path: &str) -> Result<(), String> {
    discard_files_changes_impl(repo_path, vec![file_path.to_string()])
}

pub fn discard_files_changes_impl(repo_path: &str, file_paths: Vec<String>) -> Result<(), String> {
    let repo = git2::Repository::open(repo_path)
        .map_err(|e| format!("Failed to open repository: {}", e))?;
    let workdir = repo.workdir().ok_or("Failed to get repository working directory")?;

    for file_path in &file_paths {
        let full_path = workdir.join(file_path);
        let path = Path::new(file_path);

        let status = repo.status_file(path).unwrap_or(git2::Status::empty());

        if status.is_wt_new() {
            if full_path.exists() {
                if full_path.is_dir() {
                    let _ = std::fs::remove_dir_all(&full_path);
                } else {
                    let _ = std::fs::remove_file(&full_path);
                }
            }
            let _ = Command::new("git")
                .args(&["clean", "-f", "-d", "--", file_path])
                .current_dir(workdir)
                .output();
        } else {
            let mut checkout_done = false;
            if let Ok(out) = Command::new("git")
                .args(&["checkout", "--", file_path])
                .current_dir(workdir)
                .output()
            {
                if out.status.success() {
                    checkout_done = true;
                }
            }

            if !checkout_done {
                if let Ok(out) = Command::new("git")
                    .args(&["restore", "--", file_path])
                    .current_dir(workdir)
                    .output()
                {
                    if out.status.success() {
                        checkout_done = true;
                    }
                }
            }

            if !checkout_done && full_path.exists() {
                if full_path.is_dir() {
                    let _ = std::fs::remove_dir_all(&full_path);
                } else {
                    let _ = std::fs::remove_file(&full_path);
                }
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;
    use std::fs;
    use std::path::Path;

    fn setup_test_repo() -> (TempDir, git2::Repository) {
        let dir = TempDir::new().expect("Failed to create temp dir");
        let repo = git2::Repository::init(dir.path()).expect("Failed to init repo");

        let mut config = repo.config().expect("Failed to get config");
        config.set_str("user.name", "Test Committer").expect("Failed to set user.name");
        config.set_str("user.email", "committer@test.com").expect("Failed to set user.email");

        (dir, repo)
    }

    fn create_commit(repo: &git2::Repository, message: &str, file_name: &str, content: &str) -> git2::Oid {
        let workdir = repo.workdir().expect("No workdir");
        let file_path = workdir.join(file_name);
        fs::write(&file_path, content).expect("Failed to write file");

        let mut index = repo.index().expect("Failed to get index");
        index.add_path(Path::new(file_name)).expect("Failed to add path to index");
        index.write().expect("Failed to write index");

        let tree_id = index.write_tree().expect("Failed to write tree");
        let tree = repo.find_tree(tree_id).expect("Failed to find tree");

        let sig = git2::Signature::now("Test Committer", "committer@test.com").expect("Failed to create signature");

        let parents = match repo.head() {
            Ok(head_ref) => {
                let target = head_ref.target().expect("HEAD has no target");
                vec![repo.find_commit(target).expect("Failed to find parent commit")]
            }
            Err(_) => vec![],
        };

        let parent_refs: Vec<&git2::Commit> = parents.iter().collect();

        repo.commit(
            Some("HEAD"),
            &sig,
            &sig,
            message,
            &tree,
            &parent_refs,
        ).expect("Failed to create commit")
    }

    #[test]
    fn test_parse_file_status_conflicted() {
        let status = git2::Status::CONFLICTED;
        let (staged, unstaged) = parse_file_status(status);
        assert_eq!(staged, Some("Conflict".to_string()));
        assert_eq!(unstaged, Some("Conflict".to_string()));
    }

    #[test]
    fn test_parse_file_status_index_variations() {
        let (staged, unstaged) = parse_file_status(git2::Status::INDEX_NEW);
        assert_eq!(staged, Some("Added".to_string()));
        assert_eq!(unstaged, None);

        let (staged, _) = parse_file_status(git2::Status::INDEX_MODIFIED);
        assert_eq!(staged, Some("Modified".to_string()));

        let (staged, _) = parse_file_status(git2::Status::INDEX_DELETED);
        assert_eq!(staged, Some("Deleted".to_string()));

        let (staged, _) = parse_file_status(git2::Status::INDEX_RENAMED);
        assert_eq!(staged, Some("Renamed".to_string()));

        let (staged, _) = parse_file_status(git2::Status::INDEX_TYPECHANGE);
        assert_eq!(staged, Some("Typechange".to_string()));
    }

    #[test]
    fn test_parse_file_status_worktree_variations() {
        let (staged, unstaged) = parse_file_status(git2::Status::WT_NEW);
        assert_eq!(staged, None);
        assert_eq!(unstaged, Some("Untracked".to_string()));

        let (_, unstaged) = parse_file_status(git2::Status::WT_MODIFIED);
        assert_eq!(unstaged, Some("Modified".to_string()));

        let (_, unstaged) = parse_file_status(git2::Status::WT_DELETED);
        assert_eq!(unstaged, Some("Deleted".to_string()));

        let (_, unstaged) = parse_file_status(git2::Status::WT_RENAMED);
        assert_eq!(unstaged, Some("Renamed".to_string()));

        let (_, unstaged) = parse_file_status(git2::Status::WT_TYPECHANGE);
        assert_eq!(unstaged, Some("Typechange".to_string()));
    }

    #[test]
    fn test_parse_file_status_clean() {
        let (staged, unstaged) = parse_file_status(git2::Status::empty());
        assert_eq!(staged, None);
        assert_eq!(unstaged, None);
    }

    #[test]
    fn test_parse_file_status_staged_and_unstaged() {
        let status = git2::Status::INDEX_NEW | git2::Status::WT_MODIFIED;
        let (staged, unstaged) = parse_file_status(status);
        assert_eq!(staged, Some("Added".to_string()));
        assert_eq!(unstaged, Some("Modified".to_string()));
    }

    #[test]
    fn test_get_git_status_lifecycle() {
        let (dir, _repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        // 1. Initial clean status
        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert!(status.files.is_empty());

        // 2. Create untracked file
        fs::write(dir.path().join("file.txt"), "hello world").unwrap();
        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert_eq!(status.files.len(), 1);
        assert_eq!(status.files[0].path, "file.txt");
        assert_eq!(status.files[0].unstaged_status, Some("Untracked".to_string()));
        assert_eq!(status.files[0].staged_status, None);

        // 3. Stage the file
        stage_file_impl(repo_path, "file.txt").expect("Failed to stage file");
        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert_eq!(status.files.len(), 1);
        assert_eq!(status.files[0].staged_status, Some("Added".to_string()));
        assert_eq!(status.files[0].unstaged_status, None);

        // 4. Unstage the file
        unstage_file_impl(repo_path, "file.txt").expect("Failed to unstage file");
        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert_eq!(status.files.len(), 1);
        assert_eq!(status.files[0].unstaged_status, Some("Untracked".to_string()));
        assert_eq!(status.files[0].staged_status, None);
    }

    #[test]
    fn test_stage_and_unstage_multiple_files() {
        let (dir, _repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        fs::write(dir.path().join("a.txt"), "aaa").unwrap();
        fs::write(dir.path().join("b.txt"), "bbb").unwrap();
        fs::write(dir.path().join("c.txt"), "ccc").unwrap();

        let files = vec!["a.txt".to_string(), "b.txt".to_string(), "c.txt".to_string()];
        stage_files_impl(repo_path, files.clone()).expect("Failed to stage multiple files");

        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert_eq!(status.files.len(), 3);
        for f in &status.files {
            assert_eq!(f.staged_status, Some("Added".to_string()));
        }

        unstage_files_impl(repo_path, files).expect("Failed to unstage multiple files");
        let status = get_git_status_impl(repo_path).expect("Failed to get status");
        assert_eq!(status.files.len(), 3);
        for f in &status.files {
            assert_eq!(f.unstaged_status, Some("Untracked".to_string()));
        }
    }

    #[test]
    fn test_get_git_log_and_limits() {
        let (dir, repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        create_commit(&repo, "Initial commit", "init.txt", "initial");
        create_commit(&repo, "Second commit", "second.txt", "second content");
        create_commit(&repo, "Third commit", "third.txt", "third content");

        let logs = get_git_log_impl(repo_path, None).expect("Failed to get git log");
        assert_eq!(logs.len(), 3);
        assert_eq!(logs[0].message, "Third commit");
        assert_eq!(logs[1].message, "Second commit");
        assert_eq!(logs[2].message, "Initial commit");
        assert_eq!(logs[0].short_id.len(), 7);
        assert_eq!(logs[0].author, "Test Committer");
        assert_eq!(logs[0].email, "committer@test.com");
        assert_eq!(logs[0].parents.len(), 1);
        assert_eq!(logs[2].parents.len(), 0);

        let limited_logs = get_git_log_impl(repo_path, Some(2)).expect("Failed to get limited log");
        assert_eq!(limited_logs.len(), 2);
        assert_eq!(limited_logs[0].message, "Third commit");
        assert_eq!(limited_logs[1].message, "Second commit");
    }

    #[test]
    fn test_get_branches_and_all_branches() {
        let (dir, repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        create_commit(&repo, "Initial commit", "README.md", "hello");

        let head_commit = repo.head().unwrap().peel_to_commit().unwrap();
        repo.branch("feature/alpha", &head_commit, false).expect("Failed to create branch");

        let local_branches = get_branches_impl(repo_path).expect("Failed to get branches");
        assert!(local_branches.contains(&"feature/alpha".to_string()));

        let all_branches = get_all_branches_impl(repo_path).expect("Failed to get all branches");
        let feature = all_branches.iter().find(|b| b.name == "feature/alpha");
        assert!(feature.is_some());
        assert_eq!(feature.unwrap().is_remote, false);
    }

    #[test]
    fn test_get_file_diff_unstaged_and_staged() {
        let (dir, repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        create_commit(&repo, "Initial commit", "code.txt", "line 1\nline 2\nline 3\n");

        fs::write(dir.path().join("code.txt"), "line 1\nline 2 modified\nline 3\nline 4\n").unwrap();

        let unstaged_diff = get_file_diff_impl(repo_path, "code.txt", false).expect("Failed to get unstaged diff");
        assert!(!unstaged_diff.hunks.is_empty());
        let hunk = &unstaged_diff.hunks[0];
        let has_add = hunk.lines.iter().any(|l| l.origin == '+');
        let has_del = hunk.lines.iter().any(|l| l.origin == '-');
        assert!(has_add);
        assert!(has_del);

        stage_file_impl(repo_path, "code.txt").unwrap();
        let staged_diff = get_file_diff_impl(repo_path, "code.txt", true).expect("Failed to get staged diff");
        assert!(!staged_diff.hunks.is_empty());
        let staged_hunk = &staged_diff.hunks[0];
        assert!(staged_hunk.lines.iter().any(|l| l.origin == '+'));
    }

    #[test]
    fn test_discard_file_changes_untracked_and_modified() {
        let (dir, repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        // 1. Untracked file
        let untracked_path = dir.path().join("temp.txt");
        fs::write(&untracked_path, "temporary").unwrap();
        assert!(untracked_path.exists());
        discard_file_changes_impl(repo_path, "temp.txt").expect("Failed to discard untracked");
        assert!(!untracked_path.exists());

        // 2. Modified committed file
        create_commit(&repo, "Base commit", "tracked.txt", "original content");
        let tracked_path = dir.path().join("tracked.txt");
        fs::write(&tracked_path, "dirty content").unwrap();
        assert_eq!(fs::read_to_string(&tracked_path).unwrap(), "dirty content");

        discard_file_changes_impl(repo_path, "tracked.txt").expect("Failed to discard modified");
        assert_eq!(fs::read_to_string(&tracked_path).unwrap(), "original content");
    }

    #[test]
    fn test_run_git_cli_cmd() {
        let (dir, _repo) = setup_test_repo();
        let repo_path = dir.path().to_str().unwrap();

        let res = run_git_cli_cmd_impl(repo_path, &["rev-parse".to_string(), "--is-inside-work-tree".to_string()]).expect("CLI failed");
        assert_eq!(res.exit_code, 0);
        assert_eq!(res.stdout.trim(), "true");

        let fail_res = run_git_cli_cmd_impl(repo_path, &["non-existent-subcommand-123".to_string()]).expect("CLI failed");
        assert_ne!(fail_res.exit_code, 0);
    }
}




