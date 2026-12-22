// Run a local controller, then pack only its recorded movements into the game.
// The generated variant stores results separately from ordinary time trials.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const decide = require('./racer.cjs');
const read = file => fs.readFileSync(file, 'utf8');
const {Run, routeAt, at, format, driver, routes} = new Function(
  read('engine.js') + '\nreturn {Run, routeAt, at, format, driver, routes};'
)();

function simulate(track, controller) {
  const run = new Run(track, (track.id + 1) % 3);
  while (!run.done && run.time < 180) {
    const p = run.p;
    if (controller === driver) {
      run.tick(driver(track, p));
      continue;
    }
    const goal = track.charges.find(pad => pad.s + 25 > p.s);
    const input = controller({
      car: {...p}, time: run.time, remaining: track.length - p.s,
      pad: goal && {x: goal.x, distance: goal.s - p.s},
      road: (metres = 0) => at(track, p.s + metres)
    });
    assert(Number.isFinite(input?.steer), 'Return a finite number for steer.');
    run.tick({steer: input.steer, boost: !!input.boost, brake: !!input.brake});
  }
  if (!run.done) throw Error(track.name + ' exceeded three minutes. Check the brakes.');
  return run;
}

const opponents = [];
for (let index = 0; index < routes.length; index++) {
  const track = routeAt(index);
  const rival = simulate(track, decide);
  const reference = simulate(track, driver);
  const delta = rival.time - reference.time;
  console.log(
    track.name.padEnd(15),
    format(rival.time),
    '  Pads', rival.p.pads + '/' + track.charges.length,
    '  Reference', format(reference.time),
    '  Gap', (delta > 0 ? '+' : '') + delta.toFixed(3) + ' s'
  );
  opponents.push(rival.tape);
}

require('./build.cjs')(opponents);
console.log('Open dist/duel.html and press V to see your code drive, or Enter to race it.');
