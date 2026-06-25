# 🛠️ GitHub Profile Optimization & Cleanup Tool Suite

This repository contains an automated utility suite designed to audit, optimize, push documentation assets, and clean up inactive, empty, or academic codebases from a GitHub user account.

---

## 📂 Project Structure

```
optimization/
├── config.js                       # Central configuration loader
├── config.template.json            # Configuration template (for credentials)
├── repository_state.json           # Discovered public repository inventory state
├── github_optimization_tracker.json # Metrics, scoring, and progress tracking db
├── deletion_candidates.json        # Unified list of public deletion candidates
├── private_repositories.json       # Discovered private repository inventory
├── private_deletion_candidates.json # Unified list of private deletion candidates
├── scripts/                        # Automation script suite
│   ├── discover_repos.js           # Public repository discovery
│   ├── optimize_all.js             # Local README & metadata generator
│   ├── push_optimizations.js       # Bulk pushes optimized assets to GitHub
│   ├── run_audit.js                # Prints the current progress matrix
│   ├── check_empty.js              # Detects empty public repositories
│   ├── check_meaningless.js        # Analyzes and flags low-value/academic repos
│   ├── delete_repos.js             # Deletes public candidates (using PAT)
│   ├── check_private_repos.js      # Private repository discovery
│   ├── check_private_meaningless.js # Flags low-value/empty private repos
│   ├── delete_private_repos.js     # Deletes private candidates (using PAT)
│   └── add_devops_assets.js        # Adds Dockerfiles and CI workflows to core repos
└── reports/                        # Visual matrices and growth Roadmaps
    ├── repository_status_matrix.md # Score matrix of all active projects
    ├── optimization_progress_dashboard.md # Account metrics progress
    ├── deletion_candidates_report.md # Catalog of public deletion rationales
    ├── private_deletion_candidates_report.md # Catalog of private deletion rationales
    ├── recruiter_readiness_report.md # Persona review simulator & hiring score
    ├── pinned_recommendations.md   # Ideal pinned repos layout & descriptions
    └── growth_plan.md              # 90-day consistency roadmap
```

---

## 🚀 Setup & Configuration

### 1. Configure Credentials
The tool uses a centralized configuration system (`config.js`) that automatically loads parameters from `config.json` or your local environment.

Copy the `config.template.json` template:
```bash
cp optimization/config.template.json optimization/config.json
```
And fill in your parameters:
```json
{
  "github_username": "your_github_username",
  "github_email": "your_github_email",
  "github_name": "your_display_name",
  "github_token": "your_github_token"
}
```
*Note: `config.json` is automatically ignored in `.gitignore` to prevent credentials leaking.*

### 2. Required GitHub Token Permissions
To perform audit actions and pushing, your Personal Access Token (PAT) needs:
*   `repo` (full control of private/public repositories)

To perform deletion cleanup actions, your token also needs:
*   `delete_repo` (delete repositories)

---

## 🛠️ Usage & Operations

### 🎮 Option A: Interactive CLI (Recommended)
You can launch the user-friendly terminal menu to execute all phases interactively:
```bash
cd optimization
npm start
```

### 💻 Option B: Individual Script Commands
You can also run scripts individually using npm package commands:

#### Phase 1: Repository Discovery
Find and catalog all public repositories:
```bash
npm run discover
```

#### Phase 2: Local Document Optimization
Generate recruiter-optimized README.md files and metadata tags locally:
```bash
npm run optimize
```

#### Phase 3: Push to GitHub
Sequentially push the generated optimized assets directly to your remote repositories:
```bash
npm run push
```

#### Phase 4: DevOps & CI/CD Assets
Deploy Docker and CI workflow configurations to core projects:
```bash
npm run devops
```

#### Phase 5: Account Clutter Deletion
Flag and clean up empty draft or meaningless repositories:

**For Public Repositories:**
```bash
npm run clean:public
```

**For Private Repositories:**
```bash
npm run clean:private
```

#### Phase 6: Run Account Audit
Print the real-time scoring improvement and status matrices:
```bash
npm run audit
```
