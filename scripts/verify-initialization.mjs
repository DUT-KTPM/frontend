import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) =>
  execFileSync('git', ['-c', `safe.directory=${root}`, '-C', root, ...args], {
    encoding: 'utf8',
  }).trim();
const deleted = new Set(git('ls-files', '--deleted', '-z').split('\0'));
const files = git(
  'ls-files',
  '--cached',
  '--others',
  '--exclude-standard',
  '-z',
)
  .split('\0')
  .filter((file) => file && !deleted.has(file));

for (const file of files) {
  assert.ok(
    !/(^|\/)\.env(?:\.|$)/.test(file) || file === '.env.example',
    `Local environment file is reviewable: ${file}`,
  );
  assert.ok(!/\.(pem|key)$/.test(file), `Key file is reviewable: ${file}`);
  const source = readFileSync(path.join(root, file), 'utf8');
  assert.ok(
    !/postgres(?:ql)?:\/\/[^\s<>/'"]+:[^\s<>@'"]+@/i.test(source),
    `Credential-bearing database URL: ${file}`,
  );
  assert.ok(
    !/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(source),
    `Private key found: ${file}`,
  );
  assert.ok(
    !/\b(?:ghp|github_pat)_[A-Za-z0-9_]{20,}/.test(source),
    `Potential GitHub token: ${file}`,
  );
}

const manifest = JSON.parse(
  readFileSync(path.join(root, 'docs/reference/source-manifest.json'), 'utf8'),
);
for (const [file, hash] of Object.entries(manifest.sha256)) {
  const source = readFileSync(path.join(root, 'docs/reference', file));
  assert.equal(createHash('sha256').update(source).digest('hex'), hash, file);
}
for (const service of ['user', 'menu', 'table', 'order', 'billing']) {
  assert.ok(
    existsSync(
      path.join(
        root,
        `docs/reference/docs/api-doc/openapi/${service}.openapi.yaml`,
      ),
    ),
  );
}
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(
  readFileSync(path.join(root, 'package-lock.json'), 'utf8'),
);
assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies);
assert.deepEqual(lock.packages[''].devDependencies, pkg.devDependencies);
assert.ok(!pkg.dependencies?.pg && !pkg.dependencies?.typeorm);
assert.ok(!readdirSync(root).includes('.init-work'));
assert.ok(
  files.includes('package-lock.json') && files.includes('.env.example'),
);
console.log(
  `PASS: ${files.length} reviewable files; no detected credentials; ${Object.keys(manifest.sha256).length} source hashes verified; five OpenAPI references; lockfile aligned.`,
);
