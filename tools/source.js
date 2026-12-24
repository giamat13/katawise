/* Where a game's files are: its own folder first, then shared/. So a game replaces a shared file by having one with the same name.
   load() runs the rules and levels of a game, for programs that run without a page. */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  prettier = require('prettier');

const root = path.join(__dirname, '..');
const GAMES = fs.readdirSync(path.join(root, 'games')).filter(id => fs.existsSync(path.join(root, 'games', id, 'game.json')));

module.exports = game => {
  const file = name => {
    const own = path.join(root, 'games', game, name);
    return fs.existsSync(own) ? own : path.join(root, 'shared', name);
  };
  const read = name => fs.readFileSync(file(name.includes('.') ? name : name + '.js'), 'utf8');

  /* load(['rules', 'levels'], ['solve', 'LEVELS']) runs those files and hands over those names */
  const load = (files, names) => vm.runInNewContext(files.map(read).join('\n') + '\n;({' + names.join(',') + '})', { console });
  const write = async (name, text) =>
    fs.writeFileSync(file(name + '.js'), await prettier.format(text, { parser: 'babel', printWidth: 150, singleQuote: true, arrowParens: 'avoid' }));

  return { file, load, read, write };
};
module.exports.GAMES = GAMES;
module.exports.MAIN = 'ana-halcha-kata'; // the game on the front page, at public/index.html
