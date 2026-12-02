import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const output = 'public';
const quizPath = 'WebSBTI';
// Cloudflare injects the same-zone analytics script after the static build.
const analyticsScripts = [
  'https://static.cloudflareinsights.com/beacon.min.js',
  'https://static.cloudflareinsights.com/beacon.min.js/',
];
const blog = { scripts: new Set(), handlers: new Set(['navToReprintStatement()']) };
const quiz = { scripts: new Set(), handlers: new Set() };

function collectScripts(node, policy) {
  const attributes = node.attrs ?? [];
  if (node.tagName === 'script' &&
      !attributes.some(({ name, value }) => name === 'src' || (name === 'type' && value === 'hbeData'))) {
    const script = node.childNodes.map(child => child.value).join('');
    if (script.trim()) policy.scripts.add(script);
  }
  for (const { name, value } of attributes) {
    if (name.startsWith('on') && value.trim()) policy.handlers.add(value);
  }
  for (const child of node.childNodes ?? []) collectScripts(child, policy);
}

async function collectPages(directory, policy = blog) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectPages(path, path === join(output, quizPath) ? quiz : policy);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      // Matery uses a javascript: URL as a placeholder for its theme button.
      const safeHtml = html.replaceAll(
        'href="javascript:;" class="waves-effect waves-light" onclick="switchNightMode()"',
        'href="#" class="waves-effect waves-light" onclick="switchNightMode(); return false"',
      );
      if (safeHtml !== html) await writeFile(path, safeHtml);
      collectScripts(parse(safeHtml), policy);
    }
  }
}

function hashes(values) {
  return [...values].map(value => `'sha256-${createHash('sha256').update(value, 'utf8').digest('base64')}'`).sort();
}

function makeHeader(policy, extraDirectives, additionalScriptSources = []) {
  if (!policy.scripts.size) throw new Error('Static export did not contain the expected inline scripts.');
  const attrSources = policy.handlers.size ? ["'unsafe-hashes'", ...hashes(policy.handlers)] : ["'none'"];
  const directives = [
    "default-src 'self'",
    `script-src ${["'self'", ...hashes(policy.scripts), ...analyticsScripts, ...additionalScriptSources].join(' ')}`,
    `script-src-attr ${attrSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "frame-src 'none'",
    ...extraDirectives,
  ];
  const header = `  Content-Security-Policy: ${directives.join('; ')}`;
  if (Buffer.byteLength(header) > 2000) throw new Error('CSP exceeds the Cloudflare Pages header line limit.');
  return header;
}

await collectPages(output);

const blogHeader = makeHeader(blog, [
  "base-uri 'self'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' https:",
  "connect-src 'self' https://api.i-meto.com/meting/api",
], [
  'https://zz.bdstatic.com/linksubmit/push.js',
  'https://busuanzi.ibruce.info/busuanzi',
]);
const quizHeader = makeHeader(quiz, [
  "base-uri 'none'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
]);
const template = await readFile('source/_headers', 'utf8');
if (!/^\/\*$/m.test(template)) throw new Error('Expected a global rule in the Pages headers template.');
const headers = template.replace(/^\/\*$/m, `/*\n${blogHeader}`);
await writeFile(join(output, '_headers'),
  `${headers.trimEnd()}\n\n/${quizPath}/*\n  ! Content-Security-Policy\n${quizHeader}\n`);
console.log(`Secured blog and quiz static exports with ${blog.scripts.size + quiz.scripts.size} inline script hashes.`);
