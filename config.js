const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '..', 'config.json');

let localConfig = {};
if (fs.existsSync(configPath)) {
  try {
    localConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (e) {
    console.warn('⚠️ Warning: Failed to parse config.json. Using environment variables.');
  }
}

module.exports = {
  username: process.env.GITHUB_USERNAME || localConfig.github_username || 'YOUR_GITHUB_USERNAME',
  email: process.env.GITHUB_EMAIL || localConfig.github_email || 'YOUR_GITHUB_EMAIL',
  name: process.env.GITHUB_NAME || localConfig.github_name || 'YOUR_DISPLAY_NAME',
  token: process.env.GITHUB_TOKEN || localConfig.github_token || '',
  workspaceRoot: path.dirname(path.dirname(__dirname))
};
