import {readFileSync, existsSync} from 'node:fs';
import {loadEnvFile} from 'node:process';
import {fileURLToPath} from 'node:url';
import {makeReferenceAgent} from '../src/agent.mjs';
import {generateWithGemini} from '../src/gemini.mjs';

const env = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(env)) loadEnvFile(env);
if (!process.env.GEMINI_API_KEY) {
  console.error('Configure GEMINI_API_KEY in .env before running the live evaluation. No requests were sent.');
  process.exitCode = 1;
} else {
  const cases = JSON.parse(readFileSync(fileURLToPath(new URL('./cases.json', import.meta.url)), 'utf8'));
  const agent = makeReferenceAgent({generate: generateWithGemini});
  for (const item of cases) {
    console.log('\n### ' + item.id);
    try {
      const result = await agent.respond({message: item.message, history: item.history || []});
      console.log(result.answer);
      if (result.catalogRequest) console.log('PROPOSED CATALOG QUERY:', result.catalogRequest.query);
      console.log('MANUAL REVIEW CRITERIA:', item.evaluate.join(' | '));
    } catch (e) {
      console.error('FAILED:', e.message);
      process.exitCode = 1;
    }
  }
  console.log('\nThese cases need human scoring; this script does not certify factual correctness.');
}
