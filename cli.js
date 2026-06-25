const readline = require('readline');
const { fork } = require('child_process');
const path = require('path');
const fs = require('fs');

const configPath = path.join(__dirname, 'config.json');

// Ensure config.json exists or has a template
if (!fs.existsSync(configPath)) {
  console.log('🤖 First time configuration setup...');
  fs.copyFileSync(path.join(__dirname, 'config.template.json'), configPath);
  console.log('📝 Created config.json. Please edit this file to configure your credentials!\n');
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function runScript(scriptName) {
  return new Promise((resolve) => {
    console.log(`\n==================================================`);
    console.log(`🚀 Executing script: ${scriptName}`);
    console.log(`==================================================\n`);
    
    const child = fork(path.join(__dirname, 'scripts', scriptName), [], {
      stdio: 'inherit'
    });

    child.on('exit', (code) => {
      console.log(`\n==================================================`);
      console.log(`✅ Finished script: ${scriptName} (Exit code: ${code})`);
      console.log(`==================================================\n`);
      resolve();
    });
  });
}

async function showMenu() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║   🚀 GITHUB PROFILE OPTIMIZATION & CLEANUP TOOL SUITE      ║');
  console.log('╠════════════════════════════════════════════════════════════╣');
  console.log('║ 1. Discover Public Repositories                            ║');
  console.log('║ 2. Optimize Local READMEs & Metadata                       ║');
  console.log('║ 3. Push Optimizations to GitHub                            ║');
  console.log('║ 4. Deploy DevOps & CI/CD Assets to Core Repositories       ║');
  console.log('║ 5. Scan & Delete Empty/Academic Public Repositories        ║');
  console.log('║ 6. Scan & Delete Empty/Boilerplate Private Repositories    ║');
  console.log('║ 7. Show Profile Optimization Audit Dashboard               ║');
  console.log('║ 8. Exit                                                    ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  
  rl.question('👉 Select an option (1-8): ', async (answer) => {
    switch (answer.trim()) {
      case '1':
        await runScript('discover_repos.js');
        break;
      case '2':
        await runScript('optimize_all.js');
        break;
      case '3':
        await runScript('push_optimizations.js');
        break;
      case '4':
        await runScript('add_devops_assets.js');
        break;
      case '5':
        await runScript('check_meaningless.js');
        console.log('Press 1 to proceed with public deletion or any other key to return to menu.');
        await new Promise(r => {
          rl.question('👉 Proceed to delete? (1 = Yes, Any = No): ', async (delAns) => {
            if (delAns.trim() === '1') {
              await runScript('delete_repos.js');
            }
            r();
          });
        });
        break;
      case '6':
        await runScript('check_private_repos.js');
        await runScript('check_private_meaningless.js');
        console.log('Press 1 to proceed with private deletion or any other key to return to menu.');
        await new Promise(r => {
          rl.question('👉 Proceed to delete? (1 = Yes, Any = No): ', async (delAns) => {
            if (delAns.trim() === '1') {
              await runScript('delete_private_repos.js');
            }
            r();
          });
        });
        break;
      case '7':
        await runScript('run_audit.js');
        break;
      case '8':
        console.log('👋 Goodbye!');
        rl.close();
        process.exit(0);
      default:
        console.log('❌ Invalid option. Please select 1-8.');
    }
    
    console.log('\nPress Enter to return to menu...');
    rl.once('line', () => {
      showMenu();
    });
  });
}

// Start menu
showMenu();
