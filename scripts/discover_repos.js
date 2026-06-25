const https = require('https');
const fs = require('fs');
const path = require('path');

const config = require('../config');

const username = config.username;
const targetDir = path.join(__dirname, '..');

// Helper to write JSON files safely
function writeJson(filename, data) {
  fs.writeFileSync(path.join(targetDir, filename), JSON.stringify(data, null, 2), 'utf8');
}

console.log(`🔍 Starting Autonomous Discovery for GitHub user: ${username}...`);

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
      console.error(chunks);
      process.exit(1);
    }

    try {
      const repos = JSON.parse(chunks);
      console.log(`✅ Discovered ${repos.length} public repositories.`);

      // Read existing tracker if available to preserve scores for local repositories
      let localTracker = { repositories: [] };
      const trackerPath = path.join(targetDir, 'github_optimization_tracker.json');
      if (fs.existsSync(trackerPath)) {
        localTracker = JSON.parse(fs.readFileSync(trackerPath, 'utf8'));
      }

      const localMap = localTracker.repositories.reduce((acc, r) => {
        acc[r.repo_name] = r;
        return acc;
      }, {});

      // Classify and initialize state
      const stateList = repos.map(repo => {
        const name = repo.name;
        const description = repo.description || '';
        const language = repo.language || 'JavaScript';
        const isFork = repo.fork;
        
        // 1. Classification logic
        let classification = 'LEARNING';
        let priority = '9'; // Default low priority

        const nameLower = name.toLowerCase();
        const descLower = description.toLowerCase();

        if (nameLower.includes('portfolio')) {
          classification = 'PORTFOLIO';
          priority = '1';
        } else if (nameLower === 'soloflow' || nameLower === 'flowinvoice') {
          classification = 'SAAS';
          priority = '2';
        } else if (nameLower === 'bookflow') {
          classification = 'SAAS';
          priority = '2';
        } else if (nameLower === 'stitch') {
          classification = 'MOBILE';
          priority = '3';
        } else if (nameLower === 'splitsmart' || nameLower === 'splitwiser') {
          classification = 'FULLSTACK';
          priority = '3';
        } else if (nameLower === 'nexus') {
          classification = 'AI';
          priority = '4';
        } else if (nameLower === 'ekovym') {
          classification = 'FULLSTACK';
          priority = '3';
        } else if (nameLower === 'notes-app' || nameLower === 'notenow') {
          classification = 'FRONTEND';
          priority = '5';
        } else if (nameLower === 'snap_news' || nameLower === 'snapnews') {
          classification = 'FRONTEND';
          priority = '5';
        } else if (nameLower === 'textxpert' || nameLower === 'txt-xpert') {
          classification = 'UTILITY';
          priority = '7';
        } else if (nameLower === 'python-paint') {
          classification = 'LEARNING';
          priority = '8';
        } else if (isFork) {
          classification = 'OPEN_SOURCE';
          priority = '9';
        }

        // Check if we already optimized it locally
        let trackerName = name;
        if (name === 'soloflow') trackerName = 'flowinvoice';
        const isLocalOptimized = localMap[trackerName]?.status === 'optimized' || name === 'mohitlakhara-ind';
        const score = localMap[trackerName]?.scores?.optimized?.overall || (isLocalOptimized ? 88 : 40);

        return {
          repo: name,
          priority: priority,
          classification: classification,
          score: score,
          optimized: isLocalOptimized,
          verified: isLocalOptimized,
          language: language,
          description: description,
          stars: repo.stargazers_count,
          forks: repo.forks_count,
          html_url: repo.html_url,
          tasks: isLocalOptimized ? [] : ['Audit README', 'Check Deployment Link', 'Add Metadata Topics']
        };
      });

      // Sort by priority (ascending) and then score (descending)
      stateList.sort((a, b) => {
        if (a.priority !== b.priority) {
          return parseInt(a.priority) - parseInt(b.priority);
        }
        return b.score - a.score;
      });

      // Write inventory to repository_state.json
      writeJson('repository_state.json', stateList);

      // Write tracker tracking state
      const tracker = {
        repositories_total: stateList.length,
        repositories_completed: stateList.filter(r => r.optimized).length,
        repositories_remaining: stateList.filter(r => !r.optimized).length,
        overall_progress: Math.round((stateList.filter(r => r.optimized).length / stateList.length) * 100),
        current_repository: stateList.find(r => !r.optimized)?.repo || ''
      };
      writeJson('state.json', tracker);
      writeJson('completed.json', stateList.filter(r => r.optimized).map(r => r.repo));
      writeJson('pending.json', stateList.filter(r => !r.optimized).map(r => r.repo));
      writeJson('failed.json', []);

      console.log('==================================================');
      console.log(`📊 REPOSITORY INVENTORY SUMMARY`);
      console.log('==================================================');
      console.log(`Total Public Repositories:  ${tracker.repositories_total}`);
      console.log(`Optimized/Completed:        ${tracker.repositories_completed}`);
      console.log(`Pending Optimization:       ${tracker.repositories_remaining}`);
      console.log(`Overall Progress:           ${tracker.overall_progress}%`);
      console.log(`Next Target Repo:           ${tracker.current_repository || 'None (All Optimized!)'}`);
      console.log('==================================================\n');

    } catch (e) {
      console.error('❌ Failed to parse API response JSON:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ Request Error: ${e.message}`);
});

req.end();
