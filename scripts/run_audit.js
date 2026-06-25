const fs = require('fs');
const path = require('path');

const trackerPath = path.join(__dirname, '..', 'github_optimization_tracker.json');

if (!fs.existsSync(trackerPath)) {
  console.error(`Tracker file not found at: ${trackerPath}`);
  process.exit(1);
}

try {
  const data = JSON.parse(fs.readFileSync(trackerPath, 'utf8'));
  console.log('\n==================================================');
  console.log('🚀 GITHUB PROFILE OPTIMIZATION TRACKER');
  console.log('==================================================');
  console.log(`Total Repositories:  ${data.repositories_total}`);
  console.log(`Completed:           ${data.repositories_completed}`);
  console.log(`Remaining:           ${data.repositories_remaining}`);
  console.log(`Overall Progress:    ${data.overall_progress}%`);
  console.log('--------------------------------------------------\n');

  console.log('📁 REPOSITORY STATUS MATRIX:');
  data.repositories.forEach(repo => {
    const statusSymbol = repo.status === 'optimized' ? '✅' : '🚧';
    const change = repo.scores.optimized.overall - repo.scores.baseline.overall;
    console.log(`- ${statusSymbol} [${repo.repo_name.toUpperCase()}]`);
    console.log(`  Priority:     ${repo.priority.toUpperCase()}`);
    console.log(`  Baseline:     ${repo.scores.baseline.overall}/100`);
    console.log(`  Optimized:    ${repo.scores.optimized.overall}/100 (+${change})`);
    console.log(`  Status:       ${repo.status.toUpperCase()}`);
    if (repo.issues_found.length > 0) {
      console.log(`  Issues Resolved:`);
      repo.issues_found.forEach(issue => console.log(`    • ${issue}`));
    }
    console.log('');
  });
  console.log('==================================================\n');
} catch (e) {
  console.error('Error parsing tracker JSON:', e.message);
}
