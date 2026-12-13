import { supabase } from './utils/supabase';
// Everything the browser sends to the backend lives in this file.
// In the video we connect each function to Supabase: look for TODO(06) and TODO(08).

export type Doc = { id: number; title: string; chunks: number };
export type Source = { title: string; content: string; similarity: number };
export type ChatReply = { answer: string; sources: Source[] };

function getCountFromRow(row: any): number {
  return row.document_chunks[0]?.count ?? 0;
}

// Read the documents, with how many chunks each one has, from the `documents` table
export async function listDocuments(): Promise<Doc[]> {
  const { data } = await supabase
    .from('documents')
    .select('id, title, document_chunks(count)')
    .order('id');
  console.log('listDocuments', { data });
  const results = (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    chunks: getCountFromRow(row),
  }));

  return results;
}

// Send the file's name and text to the `ingest` Edge Function
export async function uploadDocument(file: File): Promise<void> {
  const { error } = await supabase.functions.invoke('ingest', {
    body: { title: file.name, content: await file.text() },
  });
  if (error) throw error;
}

// Send the question to the `chat` Edge Function. It returns { answer, sources }.
export async function askQuestion(question: string): Promise<ChatReply> {
  const { data, error } = await supabase.functions.invoke<ChatReply>('chat', {
    body: { question },
  });
  if (error) throw error;
  return data!;
}
