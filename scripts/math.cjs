const fs = require('node:fs');
const path = require('node:path');

// Explicit delimiters keep currency and ordinary underscores out of math parsing.
function addMath(parser, modulePath) {
 let katex, css = '', count = 0;
 function render(tex, displayMode) {
  if (!katex) {
   let entry;
   try { entry = modulePath ? require.resolve(path.resolve(modulePath)) : require.resolve('katex'); }
   catch { throw Error('Math requires KaTeX. Install katex in the task runtime and pass --katex-module PATH.'); }
   katex = require(entry);
   const dist = path.dirname(entry);
   // Chromium and modern offline readers only need the WOFF2 variant.
   // Keep the original source list if a custom KaTeX build lacks that variant.
   const stylesheet = fs.readFileSync(path.join(dist, 'katex.min.css'), 'utf8');
   const compact = stylesheet.replace(/src:([^;}]+)/g, (rule, sources) => {
    const woff2 = sources.split(',').find(url => url.includes('.woff2'));
    return woff2 ? 'src:' + woff2 : rule;
   });
   css = compact.replace(/url\(([^)]+)\)/g, (_, value) => {
    const name = value.replace(/["']/g, '');
    const local = path.resolve(dist, name);
    if (!local.startsWith(dist + path.sep)) throw Error('Invalid KaTeX font path');
    const mime = {'.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'}[path.extname(local)];
    if (!mime) throw Error('Unsupported KaTeX font format');
    return 'url(data:' + mime + ';base64,' + fs.readFileSync(local).toString('base64') + ')';
   });
   css += '\n.equation{break-inside:avoid;margin:1em 0}.katex{font-size:1.05em}.katex-display{overflow:visible}';
  }
  count++;
  return katex.renderToString(tex, {displayMode, throwOnError:true, trust:false, strict:'error', output:'htmlAndMathml', maxExpand:1000});
 }
 parser.use({extensions:[
  {name:'paperMathBlock',level:'block',start(src){return src.indexOf('\\[');},
   tokenizer(src){const m=/^\\\[\s*\n?([\s\S]*?)\\\](?:[ \t]*(?:\n|$))/.exec(src);if(m)return {type:'paperMathBlock',raw:m[0],text:m[1]};},
   renderer(token){return '<div class="equation">'+render(token.text,true)+'</div>\n';}},
  {name:'paperMathInline',level:'inline',start(src){return src.indexOf('\\(');},
   tokenizer(src){const m=/^\\\(([^\n]*?)\\\)/.exec(src);if(m)return {type:'paperMathInline',raw:m[0],text:m[1]};},
   renderer(token){return render(token.text,false);}}
 ]});
 return {get css(){return css;},get count(){return count;}};
}
module.exports = {addMath};
