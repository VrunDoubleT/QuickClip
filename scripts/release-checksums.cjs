const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

async function createChecksums(outputDir, version) {
  const files = [`QuickClip Setup ${version}.exe`, 'QuickClip-Portable.exe'];
  const lines = [];
  for (const file of files) {
    const hash = createHash('sha256');
    for await (const chunk of fs.createReadStream(path.join(outputDir, file))) hash.update(chunk);
    lines.push(`${hash.digest('hex')}  ${file}`);
  }
  const output = path.join(outputDir, 'SHA256SUMS.txt');
  fs.writeFileSync(output, `${lines.join('\n')}\n`, 'utf8');
  return output;
}

module.exports = { createChecksums };
if (require.main === module) {
  const { version } = require('../package.json');
  createChecksums(path.join(__dirname, '..', 'dist-release'), version)
    .then((output) => console.log(`Release checksums: ${output}`))
    .catch((error) => { console.error(`Could not create release checksums: ${error.message}`); process.exitCode = 1; });
}
