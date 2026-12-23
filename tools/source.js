/* The rules, the solver and the levels of the game, for programs that run without a page. */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  prettier = require('prettier');

const file = name => path.join(__dirname, '../src', name + '.js');
const read = name => fs.readFileSync(file(name), 'utf8');

/* load(['rules', 'levels'], ['solve', 'LEVELS']) runs those files and hands over those names */
const load = (files, names) => vm.runInNewContext(files.map(read).join('\n') + '\n;({' + names.join(',') + '})', { console });
const write = async (name, text) =>
  fs.writeFileSync(file(name), await prettier.format(text, { parser: 'babel', printWidth: 150, singleQuote: true, arrowParens: 'avoid' }));

module.exports = { load, read, write };
