const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '..');
const privateReposPath = path.join(targetDir, 'private_repositories.json');
const outputPath = path.join(targetDir, 'private_deletion_candidates.json');
const reportPath = path.join(targetDir, 'reports', 'private_deletion_candidates_report.md');

if (!fs.existsSync(privateReposPath)) {
  console.error('❌ Private repositories list not found. Run check_private_repos.js first.');
  process.exit(1);
}

const repos = JSON.parse(fs.readFileSync(privateReposPath, 'utf8'));
console.log(`🤖 Analyzing ${repos.length} private repositories for empty & low-value/draft codebases...`);

const candidates = [];

repos.forEach(repo => {
  const name = repo.name;
  const nameLower = name.toLowerCase();
  const lang = repo.language || '';
  const size = repo.size;

  let shouldDelete = false;
  let reason = '';
  let type = 'MEANINGLESS';

  // 1. Identify Empty/Drafts
  if (size === 0 || !repo.language) {
    shouldDelete = true;
    type = 'EMPTY';
    reason = 'Zero files, no language code, or empty draft repository.';
  }
  // 2. Identify Meaningless / Generic Placeholders
  else if (nameLower === 'first' || nameLower === 'nothing' || nameLower === 'test') {
    shouldDelete = true;
    type = 'PLACEHOLDER';
    reason = 'Generic placeholder name indicating throwaway testing code.';
  }
  // 3. Simple Starters / Boilerplates
  else if (nameLower === 'vite-react' || nameLower === 'react-vite' || nameLower === 'hello-world') {
    shouldDelete = true;
    type = 'BOILERPLATE';
    reason = 'Standard starter template boilerplate with no custom project logic.';
  }

  if (shouldDelete) {
    candidates.push({
      repo: name,
      html_url: repo.html_url,
      language: repo.language || 'None',
      size: repo.size,
      deletion_type: type,
      reason: reason
    });
  }
});

// Save to JSON
fs.writeFileSync(outputPath, JSON.stringify(candidates, null, 2), 'utf8');
console.log(`✅ Identified ${candidates.length} private deletion candidates.`);
console.log(`💾 Saved list to: ${outputPath}`);

// Write MD Report
let md = `# 🔒 Private Repository Deletion & Clean-up Report

To keep your private repository list clean and free of dead weight, the following private repositories have been flagged as empty or placeholders. 

Since these are **private**, they do not affect your public recruiter branding, but cleaning them helps keep your development environment organized.

---

## 📊 Summary
*   **Total Private Repositories Audited:** **${repos.length}**
*   **Flagged Deletion Candidates:** **${candidates.length}**
*   **Clean Private Repositories Count:** **${repos.length - candidates.length}**

---

## 🚨 Private Deletion Candidates Catalog

| Repository | Tech Stack | Type | Cleanup Rationale |
| :--- | :---: | :---: | :--- |
`;

candidates.forEach(r => {
  md += `| **${r.repo}** | ${r.language} | \`${r.deletion_type}\` | ${r.reason} |\n`;
});

md += `
---

## 🛠️ Action Plan

1. **Review Candidates:** Open [private_deletion_candidates.json](file:///${outputPath.replace(/\\/g, '/')}) to confirm the list.
2. **Execute Private Deletion Script:** Run the deletion automation script with a valid token:
   \`\`\`bash
   $env:GITHUB_TOKEN="your_actual_token_here"; node optimization/scripts/delete_private_repos.js
   \`\`\`
`;

fs.writeFileSync(reportPath, md, 'utf8');
console.log(`📝 Generated markdown report at: ${reportPath}`);
