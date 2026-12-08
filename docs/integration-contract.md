# Integration contract for the unified BDCV chatbot

Version 0.1 (experimental). This is a draft interface for a future in-process call or authenticated service. No network endpoint is currently deployed outside loopback.

## Input

`POST /api/reference` with JSON:

```json
{
  "message": "Quiero desarrollar un artículo sobre cómo se evalúa la política pública de vivienda. ¿Qué fuentes consulto?",
  "history": [
    {"role": "user", "content": "Me interesa estudiar el derecho a la vivienda."},
    {"role": "assistant", "content": "Podemos organizar la pregunta de investigación."}
  ],
  "task": {
    "goal": "Desarrollar una estrategia de investigación para un artículo",
    "subject": "Derecho a la vivienda en México",
    "assistanceNeeded": "Orientación metodológica y de fuentes"
  }
}
```

The first-contact coordinator will supply the established task and recent conversational context. Direct standalone UI usage sends only `message` and `history`. The prototype does not ask the coordinator to route requests or search the catalog independently.

## Output

```json
{
  "version": "0.1",
  "answer": "Una respuesta sustantiva en el idioma del usuario...",
  "catalogRequest": {
    "kind": "search",
    "query": "derecho vivienda indicadores Mexico",
    "purpose": "Localizar estudios sobre indicadores"
  },
  "referralRecommended": false,
  "followUpQuestion": null,
  "capabilities": {
    "catalogSearched": false,
    "sourcesVerified": false,
    "librarianContactVerified": false
  }
}
```

`catalogRequest` is `null` when no bibliographic search is proposed. The unified chatbot should decide whether to call its existing Primo component and then return verified results. Never interpret this as an executed search. A human referral flag does not identify a librarian or imply availability. Staff details require a verified institutional directory.

## Integration safeguards

1. Treat the agent as the research-consultation handler. The existing coordinator remains responsible for routing and should first be repaired so valid research questions do not trigger schema errors.
2. The coordinator should recognize a general `RESEARCH_CONSULTATION` intent, rather than forcing these requests through FAQ or Primo.
3. The reference agent should not issue external Primo calls until an explicit catalog tool interface is added. Avoid creating a second, independent catalog retrieval subsystem.
4. Do not use user-provided references as verified citations. In the future, attach server-validated source identifiers to retrieved results and pass them explicitly.
5. Use an authenticated internal interface if this component is ever deployed as a service. The current localhost HTTP endpoint has no authentication and should not be exposed publicly.
6. Define data retention and model-provider safeguards before letting real patrons enter unpublished or sensitive data. The standalone prototype does not retain messages server-side but forwards each request and recent history to the configured provider.

## Known limitations

- Standalone prototype has no actual Primo, web, legal repository, or directory access.
- No verification of a generated research strategy is possible without human evaluation and source retrieval.
- The structured model response has only one mandatory field (`answer`), reducing schema brittleness. Malformed optional fields are discarded. Invalid JSON is retried once and then produces a controlled error.
- The UI runs only on loopback and is unsuitable for public production access.
