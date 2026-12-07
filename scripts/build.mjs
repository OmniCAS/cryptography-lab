// Build the site into dist/: the static files of web/, the source library under dist/code/, and one
// data.json containing the Chinese knowledge base at top level plus complete English content under
// `data.en` (content/en/*.json and docs/book/en/*.md). The book (content/book.json) is a second
// set of Markdown chapters, rendered the same way as the articles.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import MarkdownIt from 'markdown-it';
import {mathHTML} from '../web/lib.js';
import {FIGURES} from '../web/book.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');

/** Render one article: heading ids and an outline, formulas $…$ and $$…$$, figures ```figure <id>```,
 *  links between articles written as relative paths or #/read/<id>. */
function render(chapter, text, byPath) {
  const toc = [], slugs = new Map();
  const md = new MarkdownIt({html: false, linkify: true, typographer: false, breaks: false});
  md.core.ruler.push('heading_ids', state => {
    state.tokens.forEach((token, i) => {
      if (token.type !== 'heading_open') return;
      const title = state.tokens[i + 1]?.content || '';
      const base = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
      const count = (slugs.get(base) || 0) + 1; slugs.set(base, count);
      const id = `s-${base}${count > 1 ? `-${count}` : ''}`;
      token.attrSet('id', id);
      toc.push({level: Number(token.tag.slice(1)), title, id});
    });
  });
  const linkOpen = md.renderer.rules.link_open || ((tokens, i, options, env, self) => self.renderToken(tokens, i, options));
  md.renderer.rules.link_open = (tokens, i, options, env, self) => {
    const token = tokens[i], href = token.attrGet('href') || '';
    if (/^https?:/i.test(href)) { token.attrSet('target', '_blank'); token.attrSet('rel', 'noreferrer noopener'); }
    else if (!href.startsWith('#/')) {
      const [raw, anchor] = href.split('#');
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(chapter.path), decodeURIComponent(raw)));
      if (!raw || !byPath.has(target)) throw Error(`${chapter.path}: unresolved link ${href}`);
      token.attrSet('href', `#/read/${byPath.get(target)}${anchor ? `?section=${encodeURIComponent(anchor.startsWith('s-') ? anchor : `s-${anchor}`)}` : ''}`);
    }
    return linkOpen(tokens, i, options, env, self);
  };
  md.inline.ruler.before('escape', 'math', (state, silent) => {
    if (state.src[state.pos] !== '$') return false;
    const display = state.src.startsWith('$$', state.pos), open = display ? 2 : 1;
    const end = state.src.indexOf(display ? '$$' : '$', state.pos + open);
    if (end <= state.pos + open) return false;
    if (!silent) { const token = state.push(display ? 'math_display' : 'math_inline', '', 0); token.content = state.src.slice(state.pos + open, end); }
    state.pos = end + open; return true;
  });
  md.renderer.rules.math_inline = (tokens, i) => `<span class="math">${mathHTML(tokens[i].content)}</span>`;
  md.renderer.rules.math_display = (tokens, i) => `<span class="math-display">${mathHTML(tokens[i].content)}</span>`;
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, i, options, env, self) => {
    const figure = tokens[i].info.trim().match(/^figure ([a-z0-9-]+)$/);
    if (!figure) return fence(tokens, i, options, env, self);
    if (!FIGURES.includes(figure[1])) throw Error(`${chapter.path}: unknown figure ${figure[1]}`);
    return `<div class="figure" data-figure="${figure[1]}"></div>`;
  };
  md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>';
  md.renderer.rules.table_close = () => '</table></div>';
  return {html: md.render(text), toc};
}

async function buildLocale(prefix) {
  const read = async p => JSON.parse(await fs.readFile(path.join(root, p), 'utf8'));
  const manifest = await read(`${prefix}manifest.json`);
  const byPath = new Map(manifest.chapters.map(chapter => [chapter.path, chapter.id]));
  const articles = [];
  for (const chapter of manifest.chapters) {
    const text = await fs.readFile(path.join(root, chapter.path), 'utf8');
    articles.push({...chapter, ...render(chapter, text, byPath), text});
  }
  // The book: parts of numbered chapters; each chapter is Markdown and names the pages that expand it.
  const book = await read(`${prefix}book.json`);
  const chapters = book.parts.flatMap(part => part.chapters);
  for (const chapter of chapters) {
    const text = await fs.readFile(path.join(root, chapter.path), 'utf8');
    Object.assign(chapter, render(chapter, text, byPath), {text});
  }
  for (const page of [...articles, ...chapters]) for (const match of page.html.matchAll(/href="#\/read\/([^?"]+)\?section=([^"]+)"/g)) {
    const target = articles.find(item => item.id === match[1]), section = decodeURIComponent(match[2].replace(/&amp;.*/, ''));
    if (!target?.toc.some(item => item.id === section)) throw Error(`${page.path}: unknown heading ${match[1]} / ${section}`);
  }
  return {
    book,
    handbook: await read(`${prefix}handbook.json`),
    guides: await read(`${prefix}guides.json`),
    needs: await read(`${prefix}needs.json`),
    home: await read(`${prefix}home.json`),
    articles,
  };
}

export async function build() {
  const read = async p => JSON.parse(await fs.readFile(path.join(root, p), 'utf8'));
  const zh = await buildLocale('content/');
  const en = await buildLocale('content/en/');
  // The source library: the Python teaching implementations, the runnable demonstrations behind the
  // chapters of the book, their tests, and the lab's core.
  const listing = async dir => (await fs.readdir(path.join(root, dir))).filter(name => /\.(py|js)$/.test(name) && name !== '__init__.py').sort().map(name => `${dir}/${name}`);
  const code = [...await listing('cryptolab'), ...await listing('cryptolab/demos'), ...await listing('tests'), 'web/lab-core.js'];
  const codeUsers = Object.fromEntries(code.map(file => [file, zh.guides.filter(guide => guide.code.includes(file)).map(guide => guide.id)]));
  const data = {
    ...zh,
    en,
    factoringRecords: await read('content/data/factoring-records.json'),
    code,
    codeUsers,
  };
  await fs.rm(out, {recursive: true, force: true});
  await fs.cp(path.join(root, 'web'), out, {recursive: true});
  await fs.writeFile(path.join(out, 'data.json'), JSON.stringify(data));
  console.log(`Built ${zh.book.parts.flatMap(part => part.chapters).length} book chapters, ${zh.guides.length} algorithm pages, ${zh.articles.length} articles (ZH + EN).`);
  return {data};
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
