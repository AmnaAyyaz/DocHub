import { describe, expect, it } from 'vitest'
import { emptyDocumentContent } from './documents'

describe('document model', () => {
  it('starts with a valid empty Tiptap document', () => {
    expect(emptyDocumentContent).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] })
  })
})
