import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const baseSha = process.env.BASE_SHA;
const headSha = process.env.HEAD_SHA;
const coverageDirectory = path.resolve('coverage');
const coverageFile = path.join(coverageDirectory, 'coverage-final.json');
const outputFile = path.join(coverageDirectory, 'pr-coverage.md');
const marker = '<!-- component-coverage-report -->';

function percentage(covered, total) {
  return total === 0 ? 'N/A' : `${((covered / total) * 100).toFixed(1)}%`;
}

function getMetrics(file) {
  const statements = Object.values(file.s || {});
  const functions = Object.values(file.f || {});
  const branches = Object.values(file.b || {}).flat();
  const lines = Object.values(file.l || {});

  return {
    statements: percentage(statements.filter(n => n > 0).length, statements.length),
    branches: percentage(branches.filter(n => n > 0).length, branches.length),
    functions: percentage(functions.filter(n => n > 0).length, functions.length),
    lines: percentage(lines.filter(n => n > 0).length, lines.length),
  };
}

function writeFallbackReport(message) {
  fs.mkdirSync(coverageDirectory, { recursive: true });
  fs.writeFileSync(outputFile, `${marker}\n## Component Test Coverage\n\n${message}`);
}

try {
  if (!baseSha || !headSha) throw new Error('PR base SHA or head SHA is missing.');

  if (!fs.existsSync(coverageFile)) {
    writeFallbackReport('Coverage data was not generated. Please check the workflow logs.');
    process.exit(0);
  }

  const coverageData = JSON.parse(fs.readFileSync(coverageFile, 'utf8'));
  const changedFiles = execFileSync(
    'git',
    ['diff', '--name-only', '--diff-filter=ACMR', `${baseSha}...${headSha}`],
    { encoding: 'utf8' }
  )
    .split(/\r?\n/)
    .filter(Boolean)
    .filter(file => /^src\/components\/.*\.(js|jsx)$/.test(file))
    .filter(file => !/\.(test|spec)\.(js|jsx)$/.test(file));

  const coverageMap = new Map(
    Object.entries(coverageData).map(([file, data]) => [path.resolve(file), data])
  );

  let report = `${marker}\n## Component Test Coverage\n\n`;

  if (changedFiles.length === 0) {
    report += 'No changed component files found in this PR.';
  } else {
    report += '| Changed component | Statements | Branches | Functions | Lines |\n';
    report += '|---|---:|---:|---:|---:|\n';

    for (const file of changedFiles) {
      const coverage = coverageMap.get(path.resolve(file));
      if (!coverage) {
        report += `| \`${file}\` | Not in coverage scope | - | - | - |\n`;
        continue;
      }
      const metrics = getMetrics(coverage);
      report += `| \`${file}\` | ${metrics.statements} | ${metrics.branches} | ${metrics.functions} | ${metrics.lines} |\n`;
    }
  }

  report += '\n\n*Informational report only. No coverage threshold is enforced.*';
  fs.mkdirSync(coverageDirectory, { recursive: true });
  fs.writeFileSync(outputFile, report);
  console.log('PR coverage report generated.');
} catch (error) {
  console.error(error);
  writeFallbackReport('Unable to generate the component coverage report. Please check the workflow logs.');
}
