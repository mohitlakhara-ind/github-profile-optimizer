const https = require('https');
const fs = require('fs');
const path = require('path');

const config = require('../config');

const targetDir = path.join(__dirname, '..');
const token = config.token;

console.log('🔍 Querying GitHub API to discover private repositories...');

const options = {
  hostname: 'api.github.com',
  path: '/user/repos?per_page=100&type=all',
  method: 'GET',
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) GitHub-Optimization-Agent',
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/vnd.github+json'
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
      console.error(chunks);
      process.exit(1);
    }

    try {
      const repos = JSON.parse(chunks);
      
      // Filter for private repositories
      const privateRepos = repos.filter(repo => repo.private);

      console.log('==================================================');
      console.log(`🔒 PRIVATE REPOSITORIES DISCOVERED (${privateRepos.length})`);
      console.log('==================================================');

      if (privateRepos.length === 0) {
        console.log('No private repositories found on this account.');
      } else {
        privateRepos.forEach(repo => {
          const isEmpty = repo.size === 0 || !repo.language;
          const status = isEmpty ? '🚧 Empty/Draft' : '✅ Non-Empty';
          console.log(`- Name:        ${repo.name}`);
          console.log(`  URL:         ${repo.html_url}`);
          console.log(`  Size:        ${repo.size} KB`);
          console.log(`  Language:    ${repo.language || 'None'}`);
          console.log(`  Status:      ${status}`);
          console.log(`  Created:     ${repo.created_at}`);
          console.log('--------------------------------------------------');
        });
      }

      // Save list to JSON
      const outputPath = path.join(targetDir, 'private_repositories.json');
      fs.writeFileSync(outputPath, JSON.stringify(privateRepos.map(r => ({
        name: r.name,
        html_url: r.html_url,
        size: r.size,
        language: r.language,
        created_at: r.created_at,
        is_empty: r.size === 0 || !r.language
      })), null, 2), 'utf8');

      console.log(`\n💾 Saved private repositories list to: ${outputPath}`);

    } catch (e) {
      console.error('❌ Failed to parse API response:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ API Request Error: ${e.message}`);
});

req.end();
