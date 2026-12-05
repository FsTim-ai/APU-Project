# LHDN MyInvois classification & tax corpus — ILLUSTRATIVE DEMO SEED

> **Not the official table.** The demo uses a handful of invented code definitions (004, 011, 016, 022, 027,
> 031, 045) so RAG citations work offline. **Replace this file with the official LHDN MyInvois classification
> codes (001–045) and SST tax-type tables before any real use.** Output is always labelled
> "MyInvois-Ready Draft Fields — Verify Before Official LHDN Submission".

The live corpus is defined in `backend/app/services/rag.py` (chunk IDs like `LHDN-CLASS-004`). In production,
load the official table into `rag_documents` / `rag_chunks` (pgvector) keeping the same deterministic chunk IDs.
