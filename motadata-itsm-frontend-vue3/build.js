import { execa } from 'execa'
import gitRepoInfo from 'git-repo-info';

const info = gitRepoInfo();

// Sanitize git commit info to remove sensitive author details for VAPT compliance
const sanitizedVersion = {
  shortHash: info.abbreviatedSha || 'unknown',
};

process.env.VITE_APP_VERSION = JSON.stringify(sanitizedVersion);

await execa('vite', process.argv.slice(2), {
  stdio: 'inherit',
})
