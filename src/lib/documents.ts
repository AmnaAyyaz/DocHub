import type { JSONContent } from '@tiptap/core'
import { requireSupabase } from './supabase'

export type DocumentRecord = { id: string; owner_id: string; title: string; content: JSONContent; plain_text: string; created_at: string; updated_at: string }
export type Collaborator = { user_id: string; email: string; display_name: string | null; role: 'owner' | 'viewer' | 'editor' }
export const emptyDocumentContent: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }

export async function listDocuments(): Promise<DocumentRecord[]> {
  const { data, error } = await requireSupabase().from('documents').select('*').order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as DocumentRecord[]
}
export async function createDocument(userId: string): Promise<DocumentRecord> {
  void userId
  const { data, error } = await requireSupabase().rpc('create_document', { p_title: 'Untitled document', p_content: emptyDocumentContent, p_plain_text: '' })
  if (error) throw error
  return data as DocumentRecord
}
export async function updateDocument(id: string, input: { title?: string; content?: JSONContent; plainText?: string }): Promise<void> {
  const { error } = await requireSupabase().from('documents').update({ title: input.title, content: input.content, plain_text: input.plainText }).eq('id', id)
  if (error) throw error
}
export async function deleteDocument(id: string): Promise<void> {
  const { error } = await requireSupabase().from('documents').delete().eq('id', id)
  if (error) throw error
}
export async function listCollaborators(documentId: string): Promise<Collaborator[]> {
  const { data, error } = await requireSupabase().rpc('list_document_collaborators', { p_document_id: documentId })
  if (error) throw error
  return data ?? []
}
export async function shareDocument(documentId: string, email: string, role: 'viewer' | 'editor'): Promise<Collaborator> {
  const { data, error } = await requireSupabase().rpc('share_document', { p_document_id: documentId, p_email: email.trim().toLowerCase(), p_role: role })
  if (error) throw error
  return (Array.isArray(data) ? data[0] : data) as Collaborator
}
