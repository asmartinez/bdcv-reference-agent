import http from 'node:http';
import {existsSync, readFileSync} from 'node:fs';
import {loadEnvFile} from 'node:process';
import {fileURLToPath} from 'node:url';
import {makeReferenceAgent, InputError, CompletionError} from './agent.mjs';
import {generateWithGemini} from './gemini.mjs';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) loadEnvFile(envPath);
const html = readFileSync(fileURLToPath(new URL('../public/index.html', import.meta.url)));
const agent = makeReferenceAgent({generate: generateWithGemini});
const port = Number(process.env.PORT || 8086);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');

function json(res, status, data) {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'});
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') {
    return json(res, 200, {status: 'ok', version: '0.1', providerConfigured: Boolean(process.env.GEMINI_API_KEY)});
  }
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'"});
    return res.end(html);
  }
  if (req.method !== 'POST' || req.url !== '/api/reference') return json(res, 404, {error: 'Not found.'});
  if (req.headers['content-type']?.split(';')[0] !== 'application/json')
    return json(res, 415, {error: 'Expected application/json.'});
  let body = '';
  try {
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 65000) return json(res, 413, {error: 'Request too large.'});
    }
    const response = await agent.respond(JSON.parse(body));
    return json(res, 200, response);
  } catch (error) {
    if (error instanceof InputError || error instanceof SyntaxError)
      return json(res, 400, {error: 'Invalid request.', detail: error.message});
    if (error instanceof CompletionError)
      return json(res, 502, {error: 'The model response could not be processed.'});
    // Avoid logging patron content, API keys, or full provider responses.
    console.error('[reference-agent]', error?.name || 'Error', error?.message || 'Provider failure');
    return json(res, 502, {error: 'The reference assistant is temporarily unavailable.'});
  }
});
server.requestTimeout = 40000;
server.listen(port, '127.0.0.1', () => console.log(`Reference-agent prototype at http://127.0.0.1:${port}`));
