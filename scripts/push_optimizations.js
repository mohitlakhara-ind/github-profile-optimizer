const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const config = require('../config');

const targetDir = path.join(__dirname, '..');
const workspaceRoot = path.join(targetDir, '..');
const statePath = path.join(targetDir, 'repository_state.json');
const reposDir = path.join(targetDir, 'repositories');
const tempDir = path.join(targetDir, 'temp');

if (!fs.existsSync(statePath)) {
  console.error('❌ Repository state file not found.');
  process.exit(1);
}

const repos = JSON.parse(fs.readFileSync(statePath, 'utf8'));

// Create temp directory
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

console.log(`🚀 Starting GitHub push automation for optimized repositories...`);

// Helper to run shell commands safely
function runCmd(cmd, cwd) {
  try {
    return execSync(cmd, { cwd, encoding: 'utf8', stdio: 'pipe' });
  } catch (error) {
    throw new Error(error.stderr || error.message);
  }
}

// Windows EPERM safe folder deletion
function deleteFolderRecursive(dirPath) {
  if (fs.existsSync(dirPath)) {
    try {
      fs.readdirSync(dirPath).forEach((file) => {
        const curPath = path.join(dirPath, file);
        if (fs.lstatSync(curPath).isDirectory()) {
          deleteFolderRecursive(curPath);
        } else {
          try {
            fs.chmodSync(curPath, 0o666);
          } catch (e) {}
          try {
            fs.unlinkSync(curPath);
          } catch (e) {}
        }
      });
      try {
        fs.chmodSync(dirPath, 0o666);
      } catch (e) {}
      try {
        fs.rmdirSync(dirPath);
      } catch (e) {}
    } catch (err) {
      // Prevent EBUSY crashing the script
      console.warn(`  [Warning] Temporary folder deletion deferred for: ${dirPath}`);
    }
  }
}

let pushCount = 0;
const maxPushes = 80; // Process all remaining repos in a single run

for (let i = 0; i < repos.length; i++) {
  const repo = repos[i];

  // Only push repositories that are optimized, not forks, and not pushed yet.
  if (repo.optimized && !repo.pushed) {
    
    // Skip if repo has html_url that indicates it's a fork of someone else's repo
    if (!repo.html_url.includes(config.username)) {
      console.log(`\n⏭️ Skipping fork: ${repo.repo}`);
      repo.pushed = true;
      continue;
    }

    console.log(`\n📦 Cloning and pushing optimizations for: ${repo.repo}...`);
    const clonePath = path.join(tempDir, repo.repo);

    try {
      // Clean up existing folder in temp if any
      deleteFolderRecursive(clonePath);

      // 1. Clone repo with depth 1 for speed
      console.log(`  -> Cloning ${repo.html_url}...`);
      runCmd(`git clone --depth 1 ${repo.html_url} ${repo.repo}`, tempDir);

      // 2. Determine default branch
      let branch = 'main';
      try {
        const branches = runCmd(`git branch -r`, clonePath);
        if (branches.includes('origin/master') && !branches.includes('origin/main')) {
          branch = 'master';
        }
      } catch (err) {
        console.warn(`  [Warning] Could not detect remote branches, defaulting to main.`);
      }

      console.log(`  -> Default branch detected: ${branch}`);

      // 3. Determine source path mapping for local repositories vs generated ones
      let srcRepoPath = path.join(reposDir, repo.repo);
      if (repo.repo === 'soloflow') srcRepoPath = path.join(workspaceRoot, 'flowinvoice');
      if (repo.repo === 'splitsmart') srcRepoPath = path.join(workspaceRoot, 'splitsmart');
      if (repo.repo === 'stitch') srcRepoPath = path.join(workspaceRoot, 'stitch');
      if (repo.repo === 'Mohit_Portfolio_2026') srcRepoPath = path.join(workspaceRoot, 'Mohit_Portfolio_2026');

      const srcReadme = path.join(srcRepoPath, 'README.md');
      const srcMeta = path.join(srcRepoPath, 'metadata.json');

      let copiedReadme = false;
      let copiedMeta = false;

      if (fs.existsSync(srcReadme)) {
        fs.copyFileSync(srcReadme, path.join(clonePath, 'README.md'));
        copiedReadme = true;
        console.log(`  -> Copied README.md`);
      }
      if (fs.existsSync(srcMeta)) {
        fs.copyFileSync(srcMeta, path.join(clonePath, 'metadata.json'));
        copiedMeta = true;
        console.log(`  -> Copied metadata.json`);
      }

      if (!copiedReadme && !copiedMeta) {
        console.log(`  -> No optimized files found at ${srcRepoPath}. Skipping.`);
        repo.pushed = true;
        deleteFolderRecursive(clonePath);
        continue;
      }

      // 4. Configure git user locally in clone to prevent mismatch
      runCmd(`git config user.name "${config.name}"`, clonePath);
      runCmd(`git config user.email "${config.email}"`, clonePath);

      // 5. Commit changes
      let addCmd = 'git add';
      if (copiedReadme) addCmd += ' README.md';
      if (copiedMeta) addCmd += ' metadata.json';
      runCmd(addCmd, clonePath);
      
      // Check if there are changes before committing
      const status = runCmd(`git status --porcelain`, clonePath);
      if (status.trim() === '') {
        console.log(`  -> No changes detected in files. Skipping commit/push.`);
        repo.pushed = true;
        deleteFolderRecursive(clonePath);
        continue;
      }

      runCmd(`git commit -m "docs(repo): optimize README and repository metadata"`, clonePath);

      // 6. Push to default branch
      console.log(`  -> Pushing changes to origin ${branch}...`);
      runCmd(`git push origin ${branch}`, clonePath);

      console.log(`  ✅ Successfully pushed optimizations for ${repo.repo}!`);
      repo.pushed = true;
      pushCount++;

      // Clean up clone
      deleteFolderRecursive(clonePath);

      // Pause for a moment to prevent hitting secondary limits
      runCmd(`node -e "setTimeout(() => {}, 2000)"`, targetDir);

      if (pushCount >= maxPushes) {
        console.log(`\n🛑 Reached safety limit of ${maxPushes} pushes for this execution run.`);
        break;
      }

    } catch (error) {
      console.error(`❌ Failed to push optimizations for ${repo.repo}:`, error.message);
      deleteFolderRecursive(clonePath);
    }
  }
}

// Save updated state files
fs.writeFileSync(statePath, JSON.stringify(repos, null, 2), 'utf8');

// Recalculate progress
const tracker = {
  repositories_total: repos.length,
  repositories_completed: repos.filter(r => r.pushed).length,
  repositories_remaining: repos.filter(r => !r.pushed).length,
  overall_progress: Math.round((repos.filter(r => r.pushed).length / repos.length) * 100)
};

console.log('\n==================================================');
console.log('📈 PUSH AUTOMATION PROGRESS SUMMARY');
console.log('==================================================');
console.log(`Total Repositories:  ${tracker.repositories_total}`);
console.log(`Pushed/Completed:    ${tracker.repositories_completed}`);
console.log(`Pending Push:        ${tracker.repositories_remaining}`);
console.log(`Push Progress:       ${tracker.overall_progress}%`);
console.log('==================================================\n');

if (tracker.repositories_remaining > 0) {
  console.log('💡 Run this script again to process the next batch of repositories.');
} else {
  console.log('🏆 All repositories successfully pushed and optimized on GitHub!');
}
