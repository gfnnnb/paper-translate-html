const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const script=path.resolve(__dirname,'../scripts/build_html.cjs');
function build(markdown,check,prepare=()=>[]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'paper-reader-'));
 try{
  fs.writeFileSync(path.join(dir,'input.md'),markdown);
  const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH1EAAAAASUVORK5CYII=','base64');
  fs.writeFileSync(path.join(dir,'figure & detail.png'),image);
  const extra=prepare(dir,image);
  const result=spawnSync(process.execPath,[script,'--input',path.join(dir,'input.md'),'--output',path.join(dir,'result.html'),...extra],{encoding:'utf8'});
  check(result,fs.existsSync(path.join(dir,'result.html'))?fs.readFileSync(path.join(dir,'result.html'),'utf8'):'',image);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
test('preserves source image bytes and chapter navigation',()=>{
 build('# 示例\n\n## 方法\n\n![原图](figure%20%26%20detail.png)',(r,html,image)=>{
  assert.equal(r.status,0,r.stderr);assert.ok(html.includes(image.toString('base64')));
  assert.ok(html.includes('href="#section-2"'));assert.equal(JSON.parse(r.stdout).embeddedImages,1);
 });
});
test('uses source width independently of image pixels and accepts a reviewed override',()=>{
 for(const layout of [{width_pt:104},{width_pt:104,display_width_pt:130}]){
  build('![图](figure%20%26%20detail.png)',(r,html)=>{
   assert.equal(r.status,0,r.stderr);
   assert.ok(html.includes('--figure-width:'+(layout.display_width_pt??104)+'pt'));
  },dir=>{fs.writeFileSync(path.join(dir,'figure & detail.layout.json'),JSON.stringify(layout));return [];});
 }
});
test('rejects invalid display widths',()=>{
 for(const width of [0,-1,'100%;color:red']){
  build('![图](figure%20%26%20detail.png)',(r,html)=>{assert.notEqual(r.status,0);assert.equal(html,'');},dir=>{
   fs.writeFileSync(path.join(dir,'figure & detail.layout.json'),JSON.stringify({width_pt:width}));return [];
  });
 }
});
test('embeds source typography and rejects stylesheet HTML breakout',()=>{
 for(const invalid of [false,true]){
  const css=invalid?'</style><script>alert(1)</script>':':root{--paper-color:#ec008c;--paper-font:Arial, sans-serif}';
  build('# 标题\n\n**强调** 与 *斜体*',(r,html)=>{
   if(invalid){assert.notEqual(r.status,0);assert.equal(html,'');}
   else {assert.equal(r.status,0,r.stderr);assert.ok(html.includes(css));assert.ok(html.includes('<strong>强调</strong>'));assert.ok(html.includes('<em>斜体</em>'));}
  },dir=>{const file=path.join(dir,'source.css');fs.writeFileSync(file,css);return ['--style-css',file];});
 }
});
test('missing and remote images fail without output',()=>{
 for(const src of ['missing.png','https://example.com/image.png']){
  build('![图]('+src+')',(r,html)=>{assert.notEqual(r.status,0);assert.equal(html,'');});
 }
});
test('manuscript HTML is inert and script links are removed',()=>{
 build('<script>alert("paper")</script>\n\n[unsafe](javascript:alert%281%29)',(r,html)=>{
  assert.equal(r.status,0,r.stderr);assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>alert("paper")</script>'));assert.ok(!html.includes('href="javascript:'));
 });
});



test('renders inline and numbered display math with offline fonts', () => {
 const manuscript = String.raw`样本 \(x_i\) 的均值为

\[
\bar{x}=\frac{1}{N}\sum_{i=1}^{N}x_i.\tag{1}
\]`;
 build(manuscript, (result, html) => {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).renderedMath, 2);
  assert.match(html, /<msub>/);
  assert.match(html, /<mfrac>/);
  assert.match(html, /class="tag"/);
  assert.match(html, /url\(data:font\/woff2;base64,/);
  assert.doesNotMatch(html, /url\(["']?fonts\//);
  assert.doesNotMatch(html, /data:font\/(woff|ttf);base64,/);
 });
});

test('preserves literal math in code and leaves currency alone', () => {
 const literal = String.raw`\(x_i\)`;
 const manuscript = ['Price: $5. Inline code: `' + literal + '`.', '', '```tex', literal, '```'].join('\n');
 build(manuscript, (result, html) => {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).renderedMath, 0);
  assert.ok(html.includes('<code>' + literal + '</code>'));
  assert.ok(html.includes('$5'));
 });
});

test('rejects malformed formulas before writing the reader', () => {
 build(String.raw`\(\frac{1}\)`, (result, html) => {
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /KaTeX parse error/);
  assert.equal(html, '');
 });
});

function withLayout(pages, explicit = true) {
 return (dir, image) => {
  const sha256 = require('node:crypto').createHash('sha256').update(image).digest('hex');
  const file = path.join(dir, 'source-layout.json');
  fs.writeFileSync(file, JSON.stringify({
   version: 2,
   pages: pages.map(({keys = [], ...overrides}) => ({
    width: 612, height: 792, columns: 2, margin: 48, gap: 18, font: 10,
    items: keys.map(key => ({key, file: 'figure & detail.png', sha256})),
    ...overrides
   }))
  }));
  return explicit ? ['--layout', file] : [];
 };
}

const first = '<!-- source-page: 1 -->\n';
const second = '<!-- source-page: 2 -->\n';
const picture = '![图1](figure%20%26%20detail.png)\n\n';

test('uses page-specific layout with BOM and CRLF, preserving navigation and math', () => {
 const md = '\uFEFF' + first + '## 前言\n\n' + picture + second + '## 结论\n\n\\(x_i\\)';
 build(md.replaceAll('\n', '\r\n'), (r, html) => {
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).renderedMath, 1);
  assert.match(html, /data-page="1" data-layout="612,792,2,48,18,10"/);
  assert.match(html, /data-page="2" data-layout="612,792,1,48,0,10"/);
  assert.match(html, /href="#section-2">结论/);
  assert.doesNotMatch(html, /&lt;!-- source-page/);
 }, withLayout([{keys: ['图1']}, {columns: 1, gap: 0}], false));
});

test('unrelated source-layout.json does not change legacy builds', () => {
 build('普通旧译稿', (r, html) => {
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(html, /class="source-page"/);
 }, withLayout([{}], false));
});

test('requires all original pages, in order and without unresolved placeholders', () => {
 for (const [md, message] of [
  [first + '正文', /marker/],
  [second + '附录\n' + first + '正文', /order/],
  [first + '正文\n' + second, /Empty translation/],
  [first + '【原件：式1】\n' + second + '正文', /placeholder/]
 ]) {
  build(md, (r, html) => {
   assert.notEqual(r.status, 0);
   assert.match(r.stderr, message);
   assert.equal(html, '');
  }, withLayout([{}, {}]));
 }
});

test('checks image contents, page assignment and placement counts', () => {
 const both = first + picture + second + '附录';
 for (const [md, pages, message] of [
  [both, [{keys: ['图1', '图2']}, {}], /图2/],
  [both, [{}, {keys: ['图1']}], /misplaced/],
  [first + picture + picture, [{keys: ['图1']}], /Duplicate/],
  [both, [{items: [{key: '式2', file: 'eq.png', sha256: '0'.repeat(64)}]}, {}], /式2/],
  [first + '正文', [{items: [{key: '表3', file: null, sha256: null}]}], /表3/]
 ]) {
  build(md, (r, html) => {
   assert.notEqual(r.status, 0);
   assert.match(r.stderr, message);
   assert.equal(html, '');
  }, withLayout(pages));
 }
 build(first + picture + picture, r => {
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).embeddedImages, 2);
 }, withLayout([{keys: ['图1', '图2']}]));
});

test('rejects invalid paper dimensions before writing HTML', () => {
 for (const page of [{columns: 3}, {gap: 600}, {height: '10;display:none'}]) {
  build(first + '正文', (r, html) => {
   assert.notEqual(r.status, 0);
   assert.match(r.stderr, /geometry/);
   assert.equal(html, '');
  }, withLayout([page]));
 }
});

test('resolves the same anchor independently on each page from the manifest directory', () => {
 const md = first + '正文\n【原件：式1】\n' + second + '附录\n【原件：式1】\n';
 build(md, (r, html) => {
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).embeddedImages, 2);
  assert.doesNotMatch(html, /【原件：/);
  assert.deepEqual([...html.matchAll(/--figure-width:(\d+)pt/g)].map(m => m[1]), ['130', '170']);
 }, (dir, image) => {
  const folder = path.join(dir, 'scan results');
  fs.mkdirSync(path.join(folder, 'assets'), {recursive:true});
  const [flag, file] = withLayout([{keys:['式1']}, {keys:['式1']}])(folder, image);
  const plan = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const [i, page] of plan.pages.entries()) {
   const name = 'crop-' + i;
   page.items[0].file = name + '.png';
   fs.writeFileSync(path.join(folder, 'assets', name + '.png'), image);
   fs.writeFileSync(path.join(folder, 'assets', name + '.layout.json'), JSON.stringify({width_pt:130 + 40*i}));
  }
  fs.writeFileSync(file, JSON.stringify(plan));
  return [flag, file];
 });
});
