import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { render } from './render.js';
import { fetchData } from './github.js';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const theme = args.theme ?? process.env.NS_THEME ?? 'night';
  const output = args.out ?? process.env.NS_OUTPUT ?? 'night-sky.svg';

  let data;
  if (args.fixture) {
    data = JSON.parse(await readFile(args.fixture, 'utf8'));
  } else {
    const username = args.user ?? process.env.NS_USERNAME;
    const token = args.token ?? process.env.GITHUB_TOKEN;
    if (!username || !token) {
      console.error('Usage: node src/index.js --user <login> --token <token> [--theme night|dawn] [--out file.svg]');
      console.error('   or: node src/index.js --fixture fixtures/sample-data.json');
      process.exit(1);
    }
    data = await fetchData(username, token);
  }

  const svg = render(data, { theme });
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, svg, 'utf8');
  console.log(`Wrote ${output} (${svg.length} bytes, theme: ${theme})`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
