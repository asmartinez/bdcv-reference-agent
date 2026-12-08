import {REFERENCE_INSTRUCTIONS, REFERENCE_SCHEMA} from './instructions.mjs';

export class InputError extends Error {
  constructor(message) { super(message); this.name = 'InputError'; }
}
export class CompletionError extends Error {
  constructor(message) { super(message); this.name = 'CompletionError'; }
}

export function normalizeRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InputError('Invalid request.');
  const {message, history = [], task = null} = input;
  if (typeof message !== 'string' || !message.trim() || message.length > 12000)
    throw new InputError('message must be a nonempty string of at most 12000 characters.');
  if (!Array.isArray(history) || history.length > 30) throw new InputError('history must be an array of at most 30 turns.');
  const cleanHistory = history.map(turn => {
    if (!turn || !['user', 'assistant'].includes(turn.role) ||
        typeof turn.content !== 'string' || turn.content.length > 6000)
      throw new InputError('Invalid history turn.');
    return {role: turn.role, content: turn.content};
  }).slice(-10);
  if (task !== null && (typeof task !== 'object' || Array.isArray(task)))
    throw new InputError('task must be an object or null.');
  const cleanTask = {};
  for (const key of ['goal', 'subject', 'assistanceNeeded']) {
    const value = task?.[key];
    if (value !== undefined && (typeof value !== 'string' || value.length > 500))
      throw new InputError(`Invalid task.${key}.`);
    if (value?.trim()) cleanTask[key] = value.trim();
  }
  return {message: message.trim(), history: cleanHistory, task: cleanTask};
}

export function parseCompletion(raw) {
  if (typeof raw !== 'string' || raw.length > 30000) throw new CompletionError('Invalid model output.');
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new CompletionError('Model returned malformed JSON.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
      typeof parsed.answer !== 'string' || !parsed.answer.trim() || parsed.answer.length > 20000)
    throw new CompletionError('Model returned no usable answer.');
  const maybeText = key => typeof parsed[key] === 'string' ? parsed[key].trim().slice(0, 600) : '';
  const catalogQuery = maybeText('catalogQuery');
  return {
    version: '0.1',
    answer: parsed.answer.trim(),
    catalogRequest: catalogQuery ? {kind: 'search', query: catalogQuery, purpose: maybeText('catalogPurpose')} : null,
    referralRecommended: parsed.referralRecommended === true,
    followUpQuestion: maybeText('followUpQuestion') || null,
    capabilities: {catalogSearched: false, sourcesVerified: false, librarianContactVerified: false}
  };
}

export function makeReferenceAgent({generate}) {
  if (typeof generate !== 'function') throw new TypeError('generate function required');
  return {
    async respond(input) {
      const request = normalizeRequest(input);
      const payload = JSON.stringify({
        currentRequest: request.message,
        conversation: request.history,
        establishedTask: request.task
      });
      let error;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const text = await generate({
            instruction: REFERENCE_INSTRUCTIONS + (attempt === 2 ? '\nPrevious structured output was unusable. Return valid JSON, including a nonempty answer.': ''),
            schema: REFERENCE_SCHEMA,
            payload
          });
          return parseCompletion(text);
        } catch (e) {
          error = e;
          if (!(e instanceof CompletionError) || attempt === 2) break;
        }
      }
      throw error;
    }
  };
}
