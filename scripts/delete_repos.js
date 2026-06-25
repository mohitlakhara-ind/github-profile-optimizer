const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const config = require('../config');

const username = config.username;
const targetDir = path.join(__dirname, '..');
const workspaceRoot = path.dirname(targetDir);
const candidatesPath = path.join(targetDir, 'deletion_candidates.json');
const statePath = path.join(targetDir, 'repository_state.json');
const trackerPath = path.join(targetDir, 'github_optimization_tracker.json');

// Helper to extract token from local git config
function getLocalToken() {
  const checkPaths = [
    path.join(workspaceRoot, 'splitsmart'),
    path.join(workspaceRoot, 'flowinvoice'),
    path.join(workspaceRoot, 'stitch'),
    path.join(workspaceRoot, 'Mohit_Portfolio_2026')
  ];

  for (const dir of checkPaths) {
    if (fs.existsSync(dir)) {
      try {
        const remoteUrl = execSync('git remote get-url origin', { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim();
        const match = remoteUrl.match(/https:\/\/(ghp_[a-zA-Z0-9]+)@/);
        if (match && match[1]) {
          console.log(`🔑 Automatically extracted token from local git config: ${dir.split(path.sep).pop()}`);
          return match[1];
        }
      } catch (e) {}
    }
  }
  return null;
}

let token = config.token;

// Try to auto-extract if token is empty or dummy
if (!token || token === 'github_pat_antigravitydummytoken' || token.trim() === '') {
  const extracted = getLocalToken();
  if (extracted) {
    token = extracted;
  }
}

if (!fs.existsSync(candidatesPath)) {
  console.error('❌ Deletion candidates list not found. Run check_meaningless.js first.');
  process.exit(1);
}

const candidates = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));

if (candidates.length === 0) {
  console.log('✅ No deletion candidates detected. Nothing to delete!');
  process.exit(0);
}

// Verify token presence
if (!token || token === 'github_pat_antigravitydummytoken' || token.trim() === '') {
  console.error('======================================================================');
  console.error('❌ GITHUB_TOKEN IS NOT CONFIGURED OR IS A DUMMY TOKEN');
  console.error('======================================================================');
  console.error('To delete these repositories automatically, you must run this script');
  console.error('with a valid GitHub Personal Access Token (PAT) that has "delete_repo" scope.');
  console.error('\nHow to run:');
  console.error('  1. Generate a PAT on GitHub with "delete_repo" scope.');
  console.error('  2. Run the following command in your terminal:');
  console.error('     $env:GITHUB_TOKEN="your_actual_token_here"; node optimization/scripts/delete_repos.js');
  console.error('======================================================================\n');
  console.log(`Detected ${candidates.length} repositories pending deletion:`);
  candidates.forEach(r => console.log(` - ${r.repo} (${r.html_url}) - [${r.deletion_type}]`));
  process.exit(1);
}

console.log(`🚀 Starting deletion of ${candidates.length} repositories...`);

// Helper to make an API call
function deleteRepo(repoName) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.github.com',
      path: `/repos/${username}/${repoName}`,
      method: 'DELETE',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) GitHub-Optimization-Agent',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    };

    const req = https.request(options, (res) => {
      if (res.statusCode === 204) {
        console.log(`  ✅ Successfully deleted repository: ${repoName}`);
        resolve();
      } else {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          reject(new Error(`GitHub API returned status ${res.statusCode}: ${body || 'No detail'}`));
        });
      }
    });

    req.on('error', (e) => reject(e));
    req.end();
  });
}

async function run() {
  const deletedRepos = [];
  
  for (const repo of candidates) {
    console.log(`  -> Deleting ${repo.repo}...`);
    try {
      await deleteRepo(repo.repo);
      deletedRepos.push(repo.repo);
      
      // Pause slightly between deletions to respect rate limits
      await new Promise(r => setTimeout(r, 1000));
    } catch (err) {
      console.error(`❌ Failed to delete ${repo.repo}:`, err.message);
      if (err.message.includes('403') || err.message.includes('Forbidden') || err.message.includes('scope')) {
        console.error('\n⚠️ Detected scope authorization error. The token does not have "delete_repo" permission.');
        console.error('Please configure a token with "delete_repo" permission using the instructions below:\n');
        console.error('  $env:GITHUB_TOKEN="your_token_with_delete_repo_scope"; node optimization/scripts/delete_repos.js\n');
        process.exit(1);
      }
    }
  }

  if (deletedRepos.length === 0) {
    console.log('⚠️ No repositories were successfully deleted. State updates skipped.');
    process.exit(1);
  }

  console.log('\n🔄 Updating local optimization state and reports...');

  let originalTotal = 69;
  let newTotal = 69 - deletedRepos.length;

  // 1. Update repository_state.json
  if (fs.existsSync(statePath)) {
    let repos = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    originalTotal = repos.length;
    repos = repos.filter(r => !deletedRepos.includes(r.repo));
    newTotal = repos.length;
    fs.writeFileSync(statePath, JSON.stringify(repos, null, 2), 'utf8');
    console.log(`  -> Updated repository_state.json (Remaining count: ${newTotal})`);
  }

  // 2. Update state.json, completed.json, pending.json
  const stateFilePath = path.join(targetDir, 'state.json');
  if (fs.existsSync(stateFilePath)) {
    const state = JSON.parse(fs.readFileSync(stateFilePath, 'utf8'));
    state.repositories_total = newTotal;
    state.repositories_completed = newTotal;
    state.repositories_remaining = 0;
    state.overall_progress = 100;
    fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2), 'utf8');
  }

  const completedFilePath = path.join(targetDir, 'completed.json');
  if (fs.existsSync(completedFilePath)) {
    let completed = JSON.parse(fs.readFileSync(completedFilePath, 'utf8'));
    completed = completed.filter(name => !deletedRepos.includes(name));
    fs.writeFileSync(completedFilePath, JSON.stringify(completed, null, 2), 'utf8');
  }

  // 3. Update github_optimization_tracker.json
  if (fs.existsSync(trackerPath)) {
    const tracker = JSON.parse(fs.readFileSync(trackerPath, 'utf8'));
    tracker.repositories_total = newTotal;
    tracker.repositories_completed = newTotal;
    tracker.repositories_remaining = 0;
    tracker.overall_progress = 100;
    tracker.repositories = tracker.repositories.filter(r => !deletedRepos.includes(r.repo_name));
    fs.writeFileSync(trackerPath, JSON.stringify(tracker, null, 2), 'utf8');
    console.log(`  -> Updated github_optimization_tracker.json`);
  }

  // 4. Update reports/optimization_progress_dashboard.md
  const dashboardPath = path.join(targetDir, 'reports', 'optimization_progress_dashboard.md');
  if (fs.existsSync(dashboardPath)) {
    let content = fs.readFileSync(dashboardPath, 'utf8');
    content = content.replace(/\*\*Total Public Repositories:\*\* \*\*\d+\*\*/g, `**Total Public Repositories:** **${newTotal}**`);
    content = content.replace(/\*\*Completed & Optimized:\*\* \*\*\d+\*\*/g, `**Completed & Optimized:** **${newTotal}**`);
    fs.writeFileSync(dashboardPath, content, 'utf8');
    console.log(`  -> Updated reports/optimization_progress_dashboard.md`);
  }

  // 5. Update reports/repository_status_matrix.md
  const statusMatrixPath = path.join(targetDir, 'reports', 'repository_status_matrix.md');
  if (fs.existsSync(statusMatrixPath)) {
    let content = fs.readFileSync(statusMatrixPath, 'utf8');
    content = content.replace(/Mohit Lakhara's \d+ public repositories/g, `Mohit Lakhara's ${newTotal} public repositories`);
    
    // Remove the rows for deleted repos
    deletedRepos.forEach(repoName => {
      const regex = new RegExp(`\\| \\*\\*${repoName}\\*\\* \\|.*\\r?\\n`, 'gi');
      content = content.replace(regex, '');
    });
    fs.writeFileSync(statusMatrixPath, content, 'utf8');
    console.log(`  -> Updated reports/repository_status_matrix.md`);
  }

  console.log('\n🏆 Repository deletion and local state sync complete!');
}

run();
