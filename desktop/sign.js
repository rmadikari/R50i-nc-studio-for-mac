// Ad-hoc sign the Mac app so Apple silicon will run it (not notarised).
const { execFileSync } = require('child_process');
module.exports = async ({ electronPlatformName, appOutDir, packager }) => {
  if (electronPlatformName !== 'darwin') return;
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', `${appOutDir}/${packager.appInfo.productFilename}.app`], { stdio: 'inherit' });
};
