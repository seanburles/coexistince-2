// Make a maker: someone who may sign in to the dashboard.
//
//   node scripts/maker.mjs mot
//
// It asks for a password (twice, unseen) and prints the line that names that maker in the
// DASHBOARD_USERS setting. The password itself is kept nowhere: only a salted scrypt hash of
// it, which is what src/server/auth.ts checks a sign-in against. It also offers a fresh
// DASHBOARD_SECRET, for the first time the dashboard is set up.
//
// To take a maker out, take their part out of DASHBOARD_USERS. To change a password, run
// this again for the same name and replace their part.

import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline';

const name = (process.argv[2] ?? '').trim().toLowerCase();
if (!/^[a-z0-9][a-z0-9-]{0,23}$/.test(name)) {
  console.error('Give the maker a name of up to 24 small letters, figures or hyphens:\n\n  node scripts/maker.mjs mot\n');
  process.exit(1);
}

/** Ask for a line without showing what is typed. Where there is no keyboard (a pipe), the lines are read as they come. */
function lines() {
  const tty = process.stdin.isTTY;
  const rl = createInterface({ input: process.stdin, output: tty ? process.stdout : undefined, terminal: tty });
  if (tty) rl._writeToOutput = (s) => { if (rl.unseen && !/[\r\n]/.test(s)) return; rl.output.write(s); };
  const waiting = [], had = [];
  rl.on('line', (l) => (waiting.length ? waiting.shift()(l) : had.push(l)));
  rl.on('close', () => { for (const w of waiting) w(''); });
  return {
    async ask(question) {
      if (tty) { rl.unseen = false; rl.output.write(question); rl.unseen = true; }
      const line = await new Promise((done) => (had.length ? done(had.shift()) : waiting.push(done)));
      if (tty) { rl.unseen = false; rl.output.write('\n'); }
      return line;
    },
    close: () => rl.close(),
  };
}

const io = lines();
const password = await io.ask(`A password for ${name}: `);
const again = await io.ask('The same again: ');
io.close();
if (password.length < 10) { console.error('\nA password of at least ten characters, please. Nothing was made.'); process.exit(1); }
if (password.length > 200) { console.error('\nA password of two hundred characters at most. Nothing was made.'); process.exit(1); }
if (password !== again) { console.error('\nThe two were not the same. Nothing was made.'); process.exit(1); }

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 32).toString('hex');

console.log(`
For DASHBOARD_USERS (a comma between makers, if there are others already):

  ${name}:${salt.toString('hex')}:${hash}

For DASHBOARD_SECRET, only if there is none yet (a new one signs everybody out):

  ${randomBytes(48).toString('base64url')}

Both go in the site's environment settings (in Vercel: Settings, Environment Variables),
and in a file named .env beside package.json to try them on this machine.
`);
