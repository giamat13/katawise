/* npm run build: every folder in games/ becomes public/<name>/index.html, one page with nothing to install,
   except the MAIN game, which is public/index.html. public/games/index.html is the list of them all. The code is laid out for reading, not minified. */
const fs = require('fs'),
  path = require('path'),
  prettier = require('prettier'),
  source = require('./source');

const root = path.join(__dirname, '..'),
  out = path.join(root, 'public');
// a game that does not need one of these simply has no such file
const ORDER = ['kit', 'rules', 'levels', 'engine', 'models', 'world', 'figures', 'stage', 'sound', 'words', 'daily', 'game'];
const analytics = fs.readFileSync(path.join(root, 'shared', 'analytics.html'), 'utf8').trimEnd();
const write = (file, page) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page);
  console.log(path.relative(root, file), Math.round(Buffer.byteLength(page) / 1024), 'KB');
};

(async () => {
  const tidy = (text, parser) => prettier.format(text, { parser, printWidth: 150, singleQuote: true, arrowParens: 'avoid' });
  const games = [];
  for (const id of source.GAMES) {
    const { read, file } = source(id);
    const css = await tidy(read('style.css'), 'css');
    const js = await tidy(
      ORDER.filter(name => fs.existsSync(file(name + '.js')))
        .map(read)
        .join('\n'),
      'babel',
    );
    const page = read('page.html')
      .replace('<!--ANALYTICS-->', () => analytics)
      .replace('/*CSS*/', () => css)
      .replace('/*JS*/', () => js);
    const main = id === source.MAIN;
    if (main) write(path.join(out, 'index.html'), page.replace('<html ', '<html data-games="games/index.html" '));
    else write(path.join(out, id, 'index.html'), page);
    fs.mkdirSync(path.join(out, 'games'), { recursive: true });
    fs.copyFileSync(file('card.jpg'), path.join(out, 'games', id + '.jpg'));
    games.push({ id, url: main ? '../index.html' : `../${id}/index.html`, ...JSON.parse(read('game.json')) });
  }
  const hub = fs
    .readFileSync(path.join(root, 'shared', 'hub.html'), 'utf8')
    .replace('<!--ANALYTICS-->', () => analytics)
    .replace('/*GAMES*/[]', () => JSON.stringify(games));
  write(path.join(out, 'games', 'index.html'), hub);
})();
