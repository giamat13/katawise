/* npm run build: joins src/ into index.html, one page with nothing to install.
   The code is laid out for reading, not minified. */
const fs = require('fs'),
  path = require('path'),
  prettier = require('prettier');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const ORDER = ['rules', 'levels', 'engine', 'world', 'figures', 'stage', 'sound', 'words', 'daily', 'game'];

(async () => {
  const tidy = (text, parser) => prettier.format(text, { parser, printWidth: 150, singleQuote: true, arrowParens: 'avoid' });
  const css = await tidy(read('style.css'), 'css');
  const js = await tidy(ORDER.map(name => read(name + '.js')).join('\n'), 'babel');
  const page = read('page.html')
    .replace('/*CSS*/', () => css)
    .replace('/*JS*/', () => js);
  fs.writeFileSync(path.join(root, 'index.html'), page);
  console.log('index.html', Math.round(Buffer.byteLength(page) / 1024), 'KB');
})();
