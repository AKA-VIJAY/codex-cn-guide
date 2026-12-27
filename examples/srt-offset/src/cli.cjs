'use strict';
const fs = require('node:fs');
const {shiftSrt} = require('./shift.cjs');
try {
  const args = process.argv.slice(2);
  if (args.length !== 3 || !/^[+-]?\d+$/.test(args[1])) {
    throw new Error('Usage: node src/cli.cjs input.srt offset-ms output.srt');
  }
  const [input, delta, output] = args;
  const result = shiftSrt(fs.readFileSync(input, 'utf8'), Number(delta));
  fs.writeFileSync(output, result, {encoding:'utf8',flag:'wx'});
  console.log('Created ' + output);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
