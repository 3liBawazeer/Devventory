const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const targetPlatform = process.argv[2] || 'win32';
const targetArch = process.argv[3] || (targetPlatform === process.platform ? process.arch : 'x64');

// Get electron version from node_modules/electron/package.json
const electronPkgPath = path.resolve(__dirname, '../node_modules/electron/package.json');
let electronVersion = '34.5.8';
if (fs.existsSync(electronPkgPath)) {
  try {
    const electronPkg = JSON.parse(fs.readFileSync(electronPkgPath, 'utf8'));
    electronVersion = electronPkg.version;
  } catch (e) {
    // fallback to default
  }
}

console.log(`[prepare-sqlite] Setting up better-sqlite3 for platform=${targetPlatform}, arch=${targetArch}, electron=${electronVersion}...`);

const betterSqliteDir = path.resolve(__dirname, '../node_modules/better-sqlite3');

try {
  execSync(
    `npx prebuild-install --runtime electron --target ${electronVersion} --arch ${targetArch} --platform ${targetPlatform} --verbose`,
    {
      cwd: betterSqliteDir,
      stdio: 'inherit'
    }
  );
  console.log(`[prepare-sqlite] Successfully installed better-sqlite3 prebuilt binary for ${targetPlatform}-${targetArch}.`);
} catch (error) {
  console.error(`[prepare-sqlite] Error downloading prebuilt binary for ${targetPlatform}-${targetArch}:`, error.message);
  process.exit(1);
}
