const https = require('https');
const fs = require('fs');
const path = require('path');

const config = require('../config');

const username = config.username;
const targetDir = path.join(__dirname, '..');

console.log(`🔍 Querying GitHub API to identify empty repositories for ${username}...`);

const options = {
  hostname: 'api.github.com',
  path: `/users/${username}/repos?per_page=100`,
  method: 'GET',
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) GitHub-Optimization-Agent'
  }
};

const req = https.request(options, (res) => {
  let chunks = '';

  res.on('data', (chunk) => {
    chunks += chunk;
  });

  res.on('end', () => {
    if (res.statusCode !== 200) {
      console.error(`❌ GitHub API returned status code ${res.statusCode}`);
      process.exit(1);
    }

    try {
      const repos = JSON.parse(chunks);
      console.log(`\nFound ${repos.length} total repositories. Filtering for empty repositories...\n`);

      const emptyRepos = repos.filter(repo => {
        // A repo is likely empty if size is 0 or extremely small and has no main language,
        // or if it's explicitly size 0 and has no description/files.
        const isEmptySize = repo.size === 0;
        const hasNoLanguage = !repo.language;
        return isEmptySize || (repo.size < 5 && hasNoLanguage);
      });

      console.log('==================================================');
      console.log(`🚨 DETECTED EMPTY OR DRAFT REPOSITORIES (${emptyRepos.length})`);
      console.log('==================================================');
      
      emptyRepos.forEach(repo => {
        console.log(`- Name:        ${repo.name}`);
        console.log(`  URL:         ${repo.html_url}`);
        console.log(`  Size:        ${repo.size} KB`);
        console.log(`  Language:    ${repo.language || 'None'}`);
        console.log(`  Fork:        ${repo.fork}`);
        console.log(`  Created:     ${repo.created_at}`);
        console.log(`  Description: ${repo.description || 'No description'}`);
        console.log('--------------------------------------------------');
      });

      // Write results to a JSON file for downstream tasks
      const outputPath = path.join(targetDir, 'empty_repositories.json');
      fs.writeFileSync(outputPath, JSON.stringify(emptyRepos.map(r => ({
        name: r.name,
        html_url: r.html_url,
        size: r.size,
        language: r.language,
        created_at: r.created_at,
        fork: r.fork
      })), null, 2), 'utf8');
      
      console.log(`✅ Saved empty repositories list to: ${outputPath}`);

    } catch (e) {
      console.error('❌ Failed to parse API response:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ API Request Error: ${e.message}`);
});

req.end();
