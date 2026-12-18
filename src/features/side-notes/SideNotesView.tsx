import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, Check, FolderPlus, Pencil, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { NoteSection } from '../../types/sideNote';

interface SideNotesViewProps {
  sections: NoteSection[];
  loading: boolean;
  onCreateSection: (name: string) => Promise<NoteSection | null>;
  onRenameSection: (sectionId: string, name: string) => Promise<boolean>;
  onUpdateContent: (sectionId: string, content: string) => Promise<boolean>;
  onDeleteSection: (sectionId: string) => Promise<void>;
}

/**
 * Sums all explicit signed amounts (+500, -200, +1,200.50, -₹300) written inline in a note.
 */
function parseSignedAmountsTotal(text: string): number {
  const regex = /(^|[\s(])([+-])\s*₹?\s*(\d[\d,]*(?:\.\d{1,2})?)/g;
  let total = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const sign = match[2] === '-' ? -1 : 1;
    const value = Number.parseFloat(match[3].replace(/,/g, ''));
    if (Number.isFinite(value)) {
      total += sign * value;
    }
  }
  return Math.round(total * 100) / 100;
}

function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+${formatCurrency(amount)}`;
  if (amount < 0) return `-${formatCurrency(Math.abs(amount))}`;
  return formatCurrency(0);
}

export function SideNotesView({
  sections,
  loading,
  onCreateSection,
  onRenameSection,
  onUpdateContent,
  onDeleteSection,
}: SideNotesViewProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [newSectionName, setNewSectionName] = useState('');
  const [creatingSection, setCreatingSection] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [draftContent, setDraftContent] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (sections.length === 0) {
      setSelectedSectionId(null);
      return;
    }
    if (!selectedSectionId || !sections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId(sections[0].id);
    }
  }, [sections, selectedSectionId]);

  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? null;

  useEffect(() => {
    setDraftContent(activeSection?.content ?? '');
    setSaveState('idle');
    setEditingName(false);
  }, [activeSection?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSection || !renameDraft.trim()) return;
    const ok = await onRenameSection(activeSection.id, renameDraft.trim());
    if (ok) setEditingName(false);
  };

  const handleContentChange = (nextText: string) => {
    setDraftContent(nextText);
    if (!activeSection) return;

    setSaveState('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    const targetId = activeSection.id;
    saveTimerRef.current = window.setTimeout(async () => {
      const ok = await onUpdateContent(targetId, nextText);
      setSaveState(ok ? 'saved' : 'idle');
    }, 500);
  };

  const insertTodayDate = () => {
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
    const prefix = draftContent.length > 0 && !draftContent.endsWith('\n') ? '\n' : '';
    const next = `${draftContent}${prefix}${todayLabel}: `;
    handleContentChange(next);
    textareaRef.current?.focus();
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSectionName.trim() || creatingSection) return;
    setCreatingSection(true);
    try {
      const created = await onCreateSection(newSectionName.trim());
      if (created) {
        setSelectedSectionId(created.id);
        setNewSectionName('');
      }
    } finally {
      setCreatingSection(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Loading sections...
      </div>
    );
  }

  const activeNet = parseSignedAmountsTotal(draftContent);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Sections Sidebar */}
      <aside className="space-y-3.5 lg:col-span-4">
        <form
          onSubmit={handleCreateSection}
          className="flex gap-2 rounded-2xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <input
            type="text"
            maxLength={50}
            value={newSectionName}
            onChange={(e) => setNewSectionName(e.target.value)}
            placeholder="New section (e.g. Money Lent)"
            className="min-w-0 flex-1 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:border-zinc-600 dark:focus:bg-zinc-950"
          />
          <button
            type="submit"
            disabled={!newSectionName.trim() || creatingSection}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <FolderPlus size={14} />
            Add
          </button>
        </form>

        {sections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            Create your first section above (e.g. <strong>Money Lent</strong>,{' '}
            <strong>Goa Trip</strong>, or <strong>Side Hustle</strong>).
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800 dark:bg-zinc-900">
            {sections.map((sec) => {
              const isSelected = sec.id === activeSection?.id;
              const net = parseSignedAmountsTotal(isSelected ? draftContent : sec.content);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                    isSelected
                      ? 'bg-zinc-100/80 dark:bg-zinc-800/70'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {sec.name}
                  </span>
                  <span
                    className={`ml-2 shrink-0 text-sm font-semibold tabular-nums ${
                      net > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : net < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {formatSignedCurrency(net)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      {/* Right: Notion-Style Freeform Editor */}
      <section className="lg:col-span-8">
        {!activeSection ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            Select or create a section to start writing notes with + / - amounts.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
              <div>
                {editingName ? (
                  <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={50}
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      autoFocus
                      className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-base font-semibold text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-zinc-900 p-1.5 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                      aria-label="Save section name"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingName(false)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      aria-label="Cancel rename"
                    >
                      <X size={14} />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {activeSection.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setRenameDraft(activeSection.name);
                        setEditingName(true);
                      }}
                      className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      title="Rename section"
                      aria-label="Rename section"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                )}
                <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
                  Write dates & signed amounts (e.g.{' '}
                  <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">-500</code>,{' '}
                  <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">+300</code>) anywhere
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                    activeNet > 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : activeNet < 0
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  Net: {formatSignedCurrency(activeNet)}
                </span>

                <button
                  type="button"
                  onClick={insertTodayDate}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  title="Insert today's date"
                >
                  <CalendarPlus size={13} />
                  Date
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  title="Delete section"
                  aria-label="Delete section"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Freeform Paragraph Editor */}
            <textarea
              ref={textareaRef}
              value={draftContent}
              onChange={(e) => handleContentChange(e.target.value)}
              rows={14}
              placeholder={`18 Dec: Lent Rahul -500 for dinner\n19 Dec: Rahul returned +300 via UPI\n20 Dec: Split cab -150`}
              className="w-full resize-y bg-white px-5 py-4 text-sm leading-7 text-zinc-800 outline-none placeholder:text-zinc-300 dark:bg-zinc-900 dark:text-zinc-200 dark:placeholder:text-zinc-600"
            />

            <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/60 px-5 py-2 text-[11px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-500">
              <span>Auto-sums all + and - numbers in this page</span>
              <span>
                {saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'saved'
                    ? 'Saved'
                    : ''}
              </span>
            </div>
          </div>
        )}
      </section>

      {confirmDeleteOpen && activeSection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete Section"
            className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Delete Section?
            </h3>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Are you sure you want to delete <strong>"{activeSection.name}"</strong> and all its
              notes? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = activeSection.id;
                  setConfirmDeleteOpen(false);
                  await onDeleteSection(id);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Delete Section
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
