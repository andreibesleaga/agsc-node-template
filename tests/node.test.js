'use strict';
// Builds a copy of this node in a temporary folder and checks what a reader
// relies on. No network. The build instant and the history are fixed: a small
// stand-in answers the engine's `git` calls, so the result does
// not depend on this repository's commits or on the day the test runs.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const engine = path.dirname(require.resolve('agentic-system-core/package.json'));
const INSTANT = 1798588800; // 2026-12-30T00:00:00Z
const sha256 = (data, encoding) => createHash('sha256').update(data).digest(encoding);

// Answers the engine's git questions as a repository with one commit would:
// the commit time, the tree of content/, and the history (NUL between records,
// US between header fields: hash, parents, seconds, tags, message, then files).
function fakeGit(dir, files) {
  const header = ['a'.repeat(40), '', String(INSTANT), '', 'Fixed test history\n'].join('\x1f');
  const history = `\0${header}\0\n${files.join('\n')}\n`;
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'git'), `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args.includes('rev-parse')) process.stdout.write('${'b'.repeat(40)}\\n');
else if (args.includes('-1')) process.stdout.write('${INSTANT}\\n');
else if (args.includes('log')) process.stdout.write(${JSON.stringify(history)});
else process.exit(1);
`, { mode: 0o755 });
}

function build(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'agsc-node-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const node = path.join(temp, 'node');
  for (const entry of ['agsc.config.json', 'content', '.well-known']) {
    fs.cpSync(path.join(root, entry), path.join(node, entry), { recursive: true });
  }
  const files = fs.readdirSync(path.join(node, 'content'), { recursive: true })
    .filter((name) => name.endsWith('.md'))
    .map((name) => `content/${name}`)
    .sort();
  const bin = path.join(temp, 'bin');
  fakeGit(bin, files);
  execFileSync(process.execPath, [path.join(engine, 'bin', 'agsc.js'), 'build'], {
    cwd: node,
    env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, SOURCE_DATE_EPOCH: String(INSTANT) },
    stdio: 'pipe',
  });
  return path.join(node, 'www');
}

test('a build of this node is checkable', { skip: process.platform === 'win32' && 'needs an executable script as git' }, async (t) => {
  const out = build(t);
  const read = (file) => fs.readFileSync(path.join(out, file), 'utf8');
  const { base } = JSON.parse(fs.readFileSync(path.join(root, 'agsc.config.json'), 'utf8')).site;

  await t.test('the link set passes the engine validator at Level 2, digests included', () => {
    execFileSync(process.execPath, [path.join(engine, 'tools', 'validate-wellknown'),
      path.join(out, '.well-known', 'knowledge-linkset'), '--level', '2'], { stdio: 'pipe' });
  });

  await t.test('every digest in the link set matches its file', () => {
    const [context] = JSON.parse(read('.well-known/knowledge-linkset')).linkset;
    assert.equal(context.anchor, base);
    const targets = Object.values(context).filter(Array.isArray).flat().filter((target) => target.digest);
    assert.ok(targets.length > 0);
    for (const { href, digest } of targets) {
      assert.ok(href.startsWith(base), href);
      const bytes = fs.readFileSync(path.join(out, href.slice(base.length)));
      assert.equal(digest[0], `sha-256=:${sha256(bytes, 'base64')}:`, href);
    }
  });

  await t.test('every passage digest matches its text', () => {
    const chunks = read('chunks.jsonl').trim().split('\n').map((line) => JSON.parse(line));
    assert.ok(chunks.length > 0);
    for (const chunk of chunks) assert.equal(chunk.digest, sha256(chunk.text, 'hex'), chunk.iri);
  });

  await t.test('the headers file gives the link set its media type and a strict policy', () => {
    const headers = read('_headers');
    const block = (route) => headers.split('\n\n').find((part) => part.split('\n').includes(route)) || '';
    assert.match(block('/.well-known/knowledge-linkset'),
      /Content-Type: application\/linkset\+json; profile="https:\/\/w3id\.org\/agentic-system-core\/profile\/agentic-knowledge"/);
    assert.match(block('/*'), /X-Content-Type-Options: nosniff/);
    assert.match(block('/*'), /Content-Security-Policy: default-src 'none'; script-src 'self';/);
  });

  await t.test('no page needs an inline script', () => {
    const pages = fs.readdirSync(out, { recursive: true }).filter((name) => name.endsWith('.html'));
    for (const page of pages) {
      for (const [tag] of read(page).matchAll(/<script\b[^>]*>/g)) {
        assert.match(tag, /\ssrc=|type="application\/ld\+json"/, `${page}: ${tag}`);
      }
    }
  });

  await t.test('the security contact is published', () => {
    assert.match(read('.well-known/security.txt'), /^Contact: \S+/m);
  });
});
