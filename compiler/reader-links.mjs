// Only transform real anchor start tags in the generated reader. Preserve inline
// scripts, styles, comments, downloads, controls and jumps within the document.
const tags = /<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const root = 'https://gttome.github.io/Daily-AI-Brief-Compiler/';

export function openReaderLinksSeparately(html, route) {
  const origin = new URL(route.replace(/index\.html$/, ''), root);
  return html.replace(tags, tag => {
    if (!/^<a\s/i.test(tag) || /\s(?:download|onclick|aria-controls)(?:\s|=|>)/i.test(tag)) return tag;
    const attr = name => tag.match(new RegExp('\\s'+name+'=(["\'])(.*?)\\1','i'))?.[2];
    const href = attr('href');
    if (!href || href.startsWith('#')) return tag;
    let dest;
    try { dest = new URL(href.replaceAll('&amp;', '&'), origin); } catch { return tag; }
    if (!['https:', 'http:'].includes(dest.protocol) ||
        (origin.origin === dest.origin && origin.pathname === dest.pathname && origin.search === dest.search)) return tag;
    const set = (name, value) => {
      const expr = new RegExp('\\s'+name+'=(["\'])(.*?)\\1','i');
      tag = expr.test(tag) ? tag.replace(expr, () => ' '+name+'="'+value+'"') : tag.slice(0,-1)+' '+name+'="'+value+'">';
    };
    set('target', '_blank');
    set('rel', [...new Set([...(attr('rel') || '').split(/\s+/).filter(Boolean),'noopener','noreferrer'])].join(' '));
    if (!attr('title')) set('title','Opens in a new tab');
    return tag;
  });
}
