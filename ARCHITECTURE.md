# DocHub Architecture

## Product slice

DocHub is a focused collaborative document editor. The implementation prioritizes a reliable document workflow—authenticate, create, edit, save, reopen, import, and share—over large collaboration features such as simultaneous cursors, comments, and version history.

## Stack

- React 19 + TypeScript
- Vite
- Tiptap for structured rich-text editing
- Supabase Auth for registration, login, and session persistence
- Supabase PostgreSQL for document and sharing data
- Supabase Row Level Security for backend authorization
- Tailwind CSS integration plus project-specific CSS design tokens
- Vitest for automated testing

## Frontend structure

- `src/App.tsx`: authentication flow, workspace shell, editor, import, and sharing surfaces
- `src/lib/supabase.ts`: validated Supabase client initialization
- `src/lib/documents.ts`: typed document and collaborator data operations
- `src/lib/database.types.ts`: database and RPC types
- `src/lib/documents.test.ts`: automated document model test
- `src/App.css` and `src/index.css`: visual tokens, responsive layout, and editor styling

## Persistence model

Documents store Tiptap JSON in `documents.content` and extracted searchable text in `documents.plain_text`. This preserves formatting while keeping list previews and search simple.

The database contains:

- `profiles`: public account metadata connected to `auth.users`
- `documents`: document ownership and content
- `document_collaborators`: Viewer/Editor access per document

The migration is in `supabase/migrations/0001_dochub.sql`.

## Authorization

RLS policies enforce:

- Owners can read, update, delete, and share their documents.
- Viewers can read shared documents.
- Editors can read and update shared documents.
- Collaborators cannot change ownership or manage access.

Document creation uses the `create_document` security-definer RPC so the owner is assigned from `auth.uid()` on the backend rather than trusted from browser input.

## Deliberate scope cuts

- No real-time simultaneous editing
- No comments or version history
- No DOCX conversion
- TXT and basic Markdown import only
- Sharing is limited to existing DocHub accounts
- No file storage bucket because imported files are converted into document content in the browser

These cuts keep the core workflow testable and usable within the assessment timebox.
