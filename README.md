# BDCV Reference Agent (experimental v0.1)

An independent research-consultation prototype for Biblioteca Daniel Cosío Villegas, El Colegio de México.

It helps with research questions, methodology, source-discovery strategies, and reference interviews. It does not verify legal claims, search Primo, or provide a production patron interface.

## Purpose

The unified chatbot's first-contact coordinator identifies needs; the existing Primo component retrieves catalog records. This standalone component provides substantive guidance for planning research and evaluating sources. It can propose a catalog search for a future integration, but it does not execute one.

The design draws on RUSA's *Professional Competencies for Reference and User Services Librarians* (https://www.ala.org/rusa/resources/guidelines/professional) and IFLA's *Digital Reference Guidelines* (https://www.ifla.org/wp-content/uploads/2019/05/assets/reference-and-information-services/publications/ifla-digital-reference-guidelines-en.pdf). Professional validation has not been completed.

## Requirements

Node.js 22 or later. No third-party npm dependencies. Use a Gemini API key configured in a local `.env` file; never commit credentials.

## Local setup

```sh
cp .env.example .env
# Edit .env locally to supply GEMINI_API_KEY. Never paste the key into chat.
npm test
npm start
```

Open http://127.0.0.1:8086/. The server binds to loopback only and does not persist conversation messages. Each request sends the current message and recent history to Gemini, subject to the provider's API terms. Never submit confidential research data, unpublished interviews, passwords or personal records.

`POST /api/reference` accepts a JSON request documented in `docs/integration-contract.md`. The local endpoint is unauthenticated and must not be exposed directly to the public internet.

## Tests

- `npm test`: offline parsing and contract tests, without Gemini or Primo.
- `npm run evaluate`: six live test prompts with manual evaluation criteria. Requires GEMINI_API_KEY; generates provider charges.
- `evaluation/cases.json`: test cases for methodological advice, pronoun/context handling, bibliographic-search proposals, sensitive data and legal uncertainty.

The offline suite checks behavior, not research quality. There has been no live Gemini evaluation or validation of legal sources.

## Integration

See `docs/integration-contract.md`. Eventually, the unified chatbot can send a well-established `RESEARCH_CONSULTATION` task to the reference agent. Proposed catalog requests must go through the existing Primo specialist, and verified librarian contacts must come from approved directory data. Repair the unified coordinator's schema-validation errors before connecting this component.

## Status

Experimental v0.1. Not deployed on biblio-pruebas. Not production-ready.