import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { NoteSection } from '../../types/sideNote';

export function useSideNotes(
  userId: string | undefined,
  notify: (message: string, variant?: 'success' | 'error') => void,
) {
  const [sections, setSections] = useState<NoteSection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSections = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('note_sections')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setSections((data ?? []) as NoteSection[]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load sections', 'error');
    } finally {
      setLoading(false);
    }
  }, [userId, notify]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  const createSection = async (name: string): Promise<NoteSection | null> => {
    if (!userId || !name.trim()) return null;

    const { data, error } = await supabase
      .from('note_sections')
      .insert({ user_id: userId, name: name.trim(), content: '' })
      .select()
      .single();

    if (error) {
      notify(error.message, 'error');
      return null;
    }

    const created = data as NoteSection;
    setSections((prev) => [...prev, created]);
    notify(`Section "${created.name}" created`);
    return created;
  };

  const updateSectionContent = async (sectionId: string, content: string): Promise<boolean> => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, content } : s)),
    );

    const { error } = await supabase
      .from('note_sections')
      .update({ content })
      .eq('id', sectionId);

    if (error) {
      notify(`Failed to save: ${error.message}`, 'error');
      return false;
    }
    return true;
  };

  const renameSection = async (sectionId: string, name: string): Promise<boolean> => {
    const trimmed = name.trim();
    if (!trimmed) return false;

    const prevSections = sections;
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, name: trimmed } : s)),
    );

    const { error } = await supabase
      .from('note_sections')
      .update({ name: trimmed })
      .eq('id', sectionId);

    if (error) {
      setSections(prevSections);
      notify(`Failed to rename section: ${error.message}`, 'error');
      return false;
    }
    notify('Section renamed');
    return true;
  };

  const deleteSection = async (sectionId: string) => {
    const prevSections = sections;
    setSections((prev) => prev.filter((s) => s.id !== sectionId));

    const { error } = await supabase.from('note_sections').delete().eq('id', sectionId);
    if (error) {
      setSections(prevSections);
      notify(`Failed to delete section: ${error.message}`, 'error');
      return;
    }
    notify('Section deleted');
  };

  return {
    sections,
    loading,
    createSection,
    renameSection,
    updateSectionContent,
    deleteSection,
  };
}
