# AI Workflow Note

## Tools used

- Codex inside VS Code for project inspection, implementation, debugging, browser testing, and verification.
- Supabase Dashboard SQL Editor for applying the database migration and checking RLS state.

## Where AI accelerated the work

AI was useful for quickly scaffolding the initial product shell, creating reusable editor and sharing surfaces, generating typed Supabase access helpers, and preparing the normalized PostgreSQL migration with RLS policies.

Browser-driven testing was especially useful for finding an RLS INSERT failure that static TypeScript and build checks could not detect. The request payload, authenticated role, policy configuration, and database behavior were then compared before moving document creation to a secure backend RPC.

## Output that was changed or rejected

- The original Vite starter screen was replaced with a focused DocHub workspace.
- A non-functional writing-assistant affordance was removed instead of leaving a decorative control in the product.
- The “Protected by Supabase RLS” footer label was removed because it was implementation detail rather than user value.
- The initial direct browser insert path was changed to a server-side `create_document` RPC after the browser exposed the RLS mismatch.
- Real-time collaboration, comments, version history, DOCX conversion, and file storage were intentionally not added.

## Verification

- `npm test` passed.
- `npm run lint` passed.
- `npm run build` passed.
- Supabase Auth endpoint connectivity returned HTTP 200.
- Browser-tested authentication, document creation, rename, autosave, refresh persistence, Markdown import, invalid-file validation, and sharing error handling.
- Production deployment and second-account Viewer/Editor behavior still require final external testing.
