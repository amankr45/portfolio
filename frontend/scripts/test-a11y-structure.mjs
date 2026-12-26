import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Linter } from 'eslint';
import a11yStructure from './eslint-a11y-structure.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = join(__dirname, '..');

const linter = new Linter({ configType: 'flat' });

const baseConfig = [
  {
    files: ['**/*.{js,jsx}'],
    plugins: {
      'a11y-structure': a11yStructure,
    },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'a11y-structure/sequential-headings': 'error',
      'a11y-structure/no-roleless-div-aria-label': 'error',
      'a11y-structure/require-aside-label': 'error',
    },
  },
];

function lintSnippet(code, filename = 'TestComponent.jsx') {
  return linter.verify(code, baseConfig, { filename });
}

const tests = [
  {
    name: 'passes on sequential headings with SectionHeader (h2 -> h3)',
    run() {
      const messages = lintSnippet(`
        const Achievements = ({ items }) => (
          <section>
            <SectionHeader title="Achievements" />
            <div>
              {items.map((item) => (
                <div key={item.id}>
                  <h3 className="ach-title">{item.title}</h3>
                </div>
              ))}
            </div>
          </section>
        );
      `);
      assert.equal(messages.length, 0, JSON.stringify(messages));
    },
  },
  {
    name: 'fails when a component skips from h2 (SectionHeader) to h4',
    run() {
      const messages = lintSnippet(`
        const Achievements = ({ items }) => (
          <section>
            <SectionHeader title="Achievements" />
            <div>
              {items.map((item) => (
                <div key={item.id}>
                  <h4 className="ach-title">{item.title}</h4>
                </div>
              ))}
            </div>
          </section>
        );
      `);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].ruleId, 'a11y-structure/sequential-headings');
    },
  },
  {
    name: 'fails when a component skips from native h2 to h4',
    run() {
      const messages = lintSnippet(`
        const Section = () => (
          <section>
            <h2>Heading</h2>
            <h4>Skipped</h4>
          </section>
        );
      `);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].ruleId, 'a11y-structure/sequential-headings');
    },
  },
  {
    name: 'fails when <aside> under h1 uses h3 directly (skipping h2)',
    run() {
      const messages = lintSnippet(`
        const Detail = () => (
          <main>
            <section>
              <h1>Project Title</h1>
            </section>
            <section>
              <div>
                <h2>Overview</h2>
              </div>
              <aside aria-label="Project metadata">
                <h3>Tech Stack</h3>
              </aside>
            </section>
          </main>
        );
      `);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].ruleId, 'a11y-structure/sequential-headings');
    },
  },
  {
    name: 'passes when <aside> under h1 has aria-label and uses h2 headings',
    run() {
      const messages = lintSnippet(`
        const Detail = () => (
          <main>
            <section>
              <h1>Project Title</h1>
            </section>
            <section>
              <div>
                <h2>Overview</h2>
              </div>
              <aside aria-label="Project metadata">
                <h2>Tech Stack</h2>
                <h2>Project Info</h2>
              </aside>
            </section>
          </main>
        );
      `);
      assert.equal(messages.length, 0, JSON.stringify(messages));
    },
  },
  {
    name: 'fails when a generic div sets aria-label without a role',
    run() {
      const messages = lintSnippet(`
        const Filters = () => (
          <div className="projects-filter-toolbar" aria-label="Project filters">
            <button type="button">All</button>
          </div>
        );
      `);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].ruleId, 'a11y-structure/no-roleless-div-aria-label');
    },
  },
  {
    name: 'passes when filter toolbar uses <section aria-label="Project filters"> or role="region"',
    run() {
      const messages = lintSnippet(`
        const Filters = () => (
          <>
            <section className="projects-filter-toolbar" aria-label="Project filters" />
            <div role="region" aria-label="Project filters" />
            <div role="group" aria-label="Filter by technology" />
          </>
        );
      `);
      assert.equal(messages.length, 0, JSON.stringify(messages));
    },
  },
  {
    name: 'fails when <aside> omits an accessible name',
    run() {
      const messages = lintSnippet(`
        const Sidebar = () => (
          <aside className="project-detail-sidebar">
            <h2>Tech Stack</h2>
          </aside>
        );
      `);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].ruleId, 'a11y-structure/require-aside-label');
    },
  },
  {
    name: 'passes on fixed Sections.jsx and ProjectDetail.jsx',
    run() {
      for (const relPath of [
        'src/components/Sections.jsx',
        'src/components/ProjectDetail.jsx',
      ]) {
        const content = readFileSync(join(frontendRoot, relPath), 'utf8');
        const messages = lintSnippet(content, relPath);
        assert.equal(
          messages.length,
          0,
          `${relPath} failed a11y-structure checks: ${JSON.stringify(messages)}`
        );
      }
    },
  },
];

let failed = 0;
for (const testCase of tests) {
  try {
    testCase.run();
    console.log(`[a11y-structure] PASS: ${testCase.name}`);
  } catch (err) {
    failed += 1;
    console.error(`[a11y-structure] FAIL: ${testCase.name}`);
    console.error(err);
  }
}

if (failed > 0) {
  process.exit(1);
}

console.log(`[a11y-structure] All ${tests.length} checks passed.`);
