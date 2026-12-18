export interface NoteSection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}
