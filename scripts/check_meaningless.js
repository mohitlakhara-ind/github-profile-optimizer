const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '..');
const statePath = path.join(targetDir, 'repository_state.json');
const outputPath = path.join(targetDir, 'deletion_candidates.json');
const reportPath = path.join(targetDir, 'reports', 'deletion_candidates_report.md');

if (!fs.existsSync(statePath)) {
  console.error('❌ Repository state file not found.');
  process.exit(1);
}

const repos = JSON.parse(fs.readFileSync(statePath, 'utf8'));
console.log(`🤖 Analyzing ${repos.length} repositories for empty & low-value/meaningless codebases...`);

const emptyList = [];
const meaninglessList = [];

// Classification criteria
repos.forEach(repo => {
  const name = repo.repo;
  const nameLower = name.toLowerCase();
  const descLower = (repo.description || '').toLowerCase();
  const lang = repo.language || '';
  
  // 1. Check if empty
  const isEmpty = repo.score <= 40 || nameLower === 'fitgenai' || nameLower === 'fitginiusai' || nameLower === 'game-warrior--temp';
  
  if (isEmpty) {
    emptyList.push(repo);
    return;
  }

  // 2. Identify meaningless / low-value / academic clutter
  let isMeaningless = false;
  let reason = '';

  // Academic/College C/C++ projects
  if (lang === 'C' || lang === 'C++') {
    if (nameLower.includes('hangman') || 
        nameLower.includes('calendar') || 
        nameLower.includes('conversion') || 
        nameLower.includes('convertor') || 
        nameLower.includes('battle-of-hands') || 
        nameLower.includes('rle-string') || 
        nameLower.includes('banking-system')) {
      isMeaningless = true;
      reason = 'Academic/College C exercise (console program). Dilutes professional full-stack profile.';
    }
  }

  // Template/Theme boilerplates (unless core portfolio)
  if (nameLower.includes('temp') || nameLower.includes('template')) {
    // Keep Mohit_Portfolio_2026/portfolio-Mohit-Lakhara
    if (!nameLower.includes('portfolio')) {
      isMeaningless = true;
      reason = 'Static HTML/CSS/SCSS design template or draft boilerplate. High-clutter, low-technical difficulty.';
    }
  }

  // Generic draft names
  if (nameLower.startsWith('project0') || nameLower.startsWith('project1') || nameLower === 'project') {
    isMeaningless = true;
    reason = 'Generic placeholder name indicating draft or test code.';
  }

  // Basic HTML/JS exercises
  if (nameLower === 'memorygame' || nameLower === 'coffee-master' || nameLower === 'restro-green-harmony-bistro') {
    isMeaningless = true;
    reason = 'Basic HTML/JS learning exercise; redundant with larger featured projects.';
  }

  if (isMeaningless) {
    meaninglessList.push({ ...repo, reason });
  }
});

const allCandidates = [
  ...emptyList.map(r => ({ ...r, deletion_type: 'EMPTY', reason: 'Zero files, no language code, or placeholder repository.' })),
  ...meaninglessList.map(r => ({ ...r, deletion_type: 'MEANINGLESS' }))
];

// Write to JSON
fs.writeFileSync(outputPath, JSON.stringify(allCandidates, null, 2), 'utf8');
console.log(`✅ Identified ${allCandidates.length} deletion candidates (Empty: ${emptyList.length}, Low-Value: ${meaninglessList.length}).`);
console.log(`💾 Saved list to: ${outputPath}`);

// Write MD Report
let md = `# 🗑️ Repository Deletion & Profile Clean-up Report

To project a highly professional **Full-Stack Developer** profile, your GitHub account should focus on high-impact projects (SaaS, real-time products, monorepos, functional utility apps) rather than academic exercises or empty templates.

Deleting these repositories will clean up your profile, making it easier for recruiters to find and focus on your best work.

---

## 📊 Summary
*   **Total Repositories Audited:** **${repos.length}**
*   **Empty Repositories Flagged:** **${emptyList.length}**
*   **Academic/Template Clutter Flagged:** **${meaninglessList.length}**
*   **Total Deletion Candidates:** **${allCandidates.length}**
*   **Optimized Post-Cleanup Count:** **${repos.length - allCandidates.length}** (highly targeted!)

---

## 🚨 Deletion Candidates Catalog

| Repository | Tech Stack | Type | Cleanup Rationale |
| :--- | :---: | :---: | :--- |
`;

allCandidates.forEach(r => {
  md += `| **${r.repo}** | ${r.language || 'None'} | \`${r.deletion_type}\` | ${r.reason} |\n`;
});

md += `
---

## 🛠️ Action Plan

1. **Review Candidates:** Open [deletion_candidates.json](file:///${outputPath.replace(/\\/g, '/')}) to confirm the list of flagged repositories.
2. **Execute Deletion Script:** Run the deletion automation script with a valid GitHub Token:
   \`\`\`bash
   $env:GITHUB_TOKEN="your_actual_token_here"; node optimization/scripts/delete_repos.js
   \`\`\`
   *Note: The script will automatically delete the repositories from GitHub and clean up all local tracking matrices.*
`;

fs.writeFileSync(reportPath, md, 'utf8');
console.log(`📝 Generated markdown report at: ${reportPath}`);
