# DocHub Submission

## Links

- GitHub: https://github.com/AmnaAyyaz/DocHub
- Live product: **Add the Vercel URL after deployment**
- Walkthrough video: **Add the Loom or YouTube URL in `WALKTHROUGH_URL.txt`**

## Included

- React/Vite/TypeScript source code
- Supabase migration and RLS policies
- Tiptap rich-text editor
- Authentication and session persistence
- Document CRUD and autosave
- TXT and Markdown import
- Viewer/Editor sharing model
- Automated Vitest test
- [README.md](./README.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [AI_WORKFLOW.md](./AI_WORKFLOW.md)

## Local review

```bash
npm install
npm run dev
```

Required environment variables are documented in `.env.example`. The Supabase migration must be applied before creating documents.

## Verification status

Passed locally:

- `npm test`
- `npm run lint`
- `npm run build`
- Supabase authentication connectivity
- Browser owner workflow: login, create, rename, edit, save, refresh persistence
- Browser Markdown import and invalid-file validation

Still required before final submission:

- Add production URL after deployment
- Test Viewer and Editor behavior with a second confirmed user
- Record and add the walkthrough URL
- Upload the final materials to the requested Google Drive folder
