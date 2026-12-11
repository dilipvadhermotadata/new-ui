# Git & Live Storybook: Step-by-Step Guide

This guide covers how to save your work, publish Storybook for management, and go back to older versions.

| What | Where |
|---|---|
| Project folder | `d:\ServiceOps - Design System Plus Product\new-ui` |
| Source code on GitHub (private copy of your code) | https://github.com/dilipvadhermotadata/new-ui |
| **Live Storybook for management** | **https://dilipvadhermotadata.github.io/serviceops-design-system/** |
| GitHub account to use | `dilipvadhermotadata` (never Jamesandrusan) |

> **Key idea:** saving to git and publishing the live link are **two separate steps**.
> `git commit` / `git push` save your code. Only `npm run deploy-pages` updates the live link.

---

## 0. Open the terminal

1. In VS Code: **Terminal → New Terminal** (or press ``Ctrl+` ``).
2. Go to the project folder:
   ```
   cd "d:\ServiceOps - Design System Plus Product\new-ui"
   ```

All commands below start from this folder unless the step says otherwise.

---

## 1. Daily work: save → back up → publish

### Step 1: See what you changed
```
git status
```
Files in red (or marked `M`, `??`, `D`) are changes that are not saved in git yet.

### Step 2: Save (commit) with a clear message
```
git add -A
git commit -m "Refine Avatar sizes and add Rules section"
```
Write **what** changed, not "v3" or "update", so you can find it later.

### Step 3: Back up to GitHub
```
git push
```

### Step 4: Publish to the live link
```
cd storybook
npm run deploy-pages
```
- Takes a few minutes (it rebuilds Storybook first).
- Lots of `LF will be replaced by CRLF` warnings are **normal**.
- Done when you see:
  ```
  Pushed. Live in 1–2 minutes at https://dilipvadhermotadata.github.io/serviceops-design-system/
  ```

### Step 5: Check it
Wait 1–2 minutes, open the live link and press **Ctrl+F5** (forces the browser to load the new version).
If it still looks old, try an **Incognito** window.

---

## 2. See your history (all save points)
```
git log --oneline
```
Example:
```
e1c2862 v3                      ← newest
a34cbef 10th Date End of the day
09399bb v2
42f168c V1
```
The short code on the left (e.g. `09399bb`) is the **commit ID**. You use it to go back.

Press `q` to exit the list if it opens in a pager.

---

## 3. Work with branches

A **branch** is a separate line of work. `main` is the main one; make a branch to try something without touching `main`.

### Create a new branch (from where you are now)
```
git switch -c feature/button-states
```
Name ideas: `feature/...` (new), `fix/...` (correction), `update/...` (change to existing).

### See all branches
```
git branch
```
The one with `*` is the branch you are on.

### Switch between branches
```
git switch main
git switch feature/button-states
```

### Back up a branch to GitHub (first time)
```
git push -u origin feature/button-states
```
After that, just `git push`.

### Finish: merge the branch into main
```
git switch main
git merge feature/button-states
git push
git branch -d feature/button-states
```
Then publish (section 1, step 4) so the live link shows it.

---

## 4. Go back to a previous version

First get the commit ID from `git log --oneline` (section 2).

> **Before switching:** save or park your unsaved changes, or git may refuse.
> - Save them: `git add -A` then `git commit -m "..."`
> - Or park them: `git stash` (bring back later with `git stash pop`)

### A. Just look at an old version (read-only)
```
git switch --detach 09399bb
```
Your files now look exactly like that version. To come back to the latest:
```
git switch main
```

### B. Continue working from an old version (safest)
```
git switch -c work-from-v2 09399bb
```
Creates a new branch `work-from-v2` starting at that version. Edit and commit normally; `main` is not touched.

### C. Undo a commit on main (keeps history)
```
git revert e1c2862
git push
```
Adds a new commit that cancels that commit's changes. Nothing is deleted, so it can be undone too.

---

## 5. Publish an older version to the live link (only if you mean to)

The live link shows **whatever version is open when you run deploy-pages**.

```
git switch --detach 09399bb
cd storybook
npm run deploy-pages
cd ..
git switch main
```

To put the latest back live afterwards:
```
git switch main
cd storybook
npm run deploy-pages
```

---

## 6. Doing it with clicks in VS Code (no commands)

| Task | Where |
|---|---|
| Commit | **Source Control** panel (left bar, branch icon) → type message → **Commit** |
| Push | Source Control → `...` → **Push** (or the sync icon at the bottom-left) |
| Create / switch branch | Click the **branch name** at the bottom-left of VS Code |
| Branch from an old version | Bottom-left branch name → **Create new branch from...** → pick a commit |
| Merge | Source Control → `...` → **Branch → Merge...** |

Publishing (`npm run deploy-pages`) still needs the terminal.

---

## 7. Problems & fixes

| Problem | Fix |
|---|---|
| Live link doesn't show my changes | You committed but didn't publish. Run `npm run deploy-pages` in `storybook`. Then **Ctrl+F5**. |
| Live link shows an old version | You published while on an old version or branch. `git switch main` and publish again. |
| `deploy-pages` stopped with no clear error | Just run it again; it's usually a temporary file lock. |
| Git asks me to sign in | Sign in as **dilipvadhermotadata**. |
| Push says "Repository not found" | Wrong account is saved. Windows **Credential Manager → Windows Credentials** → remove `git:https://github.com` → push again and sign in as dilipvadhermotadata. |
| `git switch` says changes would be overwritten | Commit (`git add -A`, `git commit -m "..."`) or `git stash` first. |
| "You are in 'detached HEAD' state" | Normal after option 4A. Run `git switch main` to go back. |
| Wrong name on commits | `git config --global user.name "dilipvadhermotadata"` and `git config --global user.email "dilipvadhermotadata@users.noreply.github.com"` |

---

## Quick cheat sheet

```
git status                          # what changed
git add -A                          # stage everything
git commit -m "message"             # save
git push                            # back up to GitHub
git log --oneline                   # history

git switch -c my-branch             # new branch
git switch main                     # go to main
git merge my-branch                 # bring branch into main

git switch --detach <id>            # look at old version
git switch -c new-branch <id>       # work from old version
git revert <id>                     # undo a commit safely
git stash / git stash pop           # park / restore unsaved changes

cd storybook && npm run deploy-pages   # update the live link
```
