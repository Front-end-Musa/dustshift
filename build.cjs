// Assemble a portable HTML file. The optional duel mode takes three recorded runs.
const fs = require('node:fs');
const read = name => fs.readFileSync(name, 'utf8');
const data = name => fs.readFileSync('assets/' + name).toString('base64');

function build(opponents = null) {
  const pack = {};
  for (const file of fs.readdirSync('assets').sort()) {
    if (file.endsWith('.webp')) pack[file.slice(0, -5)] = data(file);
  }
  const css = read('ui.css')
    .replace('/*#RACE#*/', data('BarlowCondensed_700Bold.woff'))
    .replace('/*#WIDE#*/', data('Montserrat_700Bold.woff'))
    .replace('/*#BODY#*/', data('Inter_400Regular.woff'));
  const code = [
    read('engine.js'), read('paint.js'), read('model.js'),
    'const shape=' + JSON.stringify(data('astra.bin')) + ';',
    'const pack=' + JSON.stringify(pack) + ';',
    'const opponents=' + JSON.stringify(opponents) + ';',
    read('play.js'), read('view.js'), 'boot();'
  ].join('\n');
  new Function(code); // Parse the assembled script before writing.
  const slots = {
    VIEW: read('view.html'),
    LOGO: new Function(read('type.js') + '\nreturn logoSVG();')(),
    CSS: css + read('view.css'),
    TITLE: opponents ? 'Code Duel' : 'Orbital Time Trials',
    SUBTITLE: opponents ? 'Code duel' : 'Orbital time trials',
    GHOST: opponents ? 'Show the programmed rival' : 'Race your personal best',
    DEMO: opponents ? 'Watch your rival' : 'Watch a demo',
    OFL: read('fonts.txt').replaceAll('--', '—'),
    JS: code
  };
  const html = read('template.html').replace(/\/\*#([A-Z]+)#\*\//g, (marker, key) => {
    if (!Object.hasOwn(slots, key)) throw Error('Missing template value ' + key);
    return slots[key];
  });
  if (html.includes('/*#')) throw Error('Unfilled template');
  const output = opponents ? 'dist/duel.html' : 'dist/index.html';
  fs.mkdirSync('dist', {recursive:true});
  fs.writeFileSync(output, html);
  console.log('Built', output, 'with', Object.keys(pack).length, 'textures in', (Buffer.byteLength(html)/1e6).toFixed(1), 'MB');
}

module.exports = build;
if (require.main === module) build();
