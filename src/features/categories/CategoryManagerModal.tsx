import { useState, type FormEvent } from 'react';
import { Archive, ArchiveRestore, GripVertical, Pencil, Plus, Trash2, X, AlertTriangle } from 'lucide-react';
import {
  AVAILABLE_ICON_NAMES,
  CategoryIcon,
  PRESET_COLORS,
} from '../../components/CategoryIcon';
import type { Category, Expense } from '../../types/expense';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  expenses: Expense[];
  onCreate: (input: { name: string; icon: string; color: string }) => Promise<void>;
  onUpdate: (
    id: string,
    input: Partial<{ name: string; icon: string; color: string; is_archived: boolean }>,
  ) => Promise<void>;
  onReorder: (orderedIds: string[]) => Promise<void>;
  onDelete: (oldId: string, targetId: string | null) => Promise<void>;
}

export function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  expenses,
  onCreate,
  onUpdate,
  onReorder,
  onDelete,
}: CategoryManagerModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Tag');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const expenseCountByCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category_id] = (acc[e.category_id] ?? 0) + 1;
    return acc;
  }, {});

  const startAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setName('');
    setIcon('Tag');
    setColor(PRESET_COLORS[0]);
  };

  const startEdit = (cat: Category) => {
    setIsAdding(false);
    setEditingId(cat.id);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      if (isAdding) {
        await onCreate({ name: name.trim(), icon, color });
      } else if (editingId) {
        await onUpdate(editingId, { name: name.trim(), icon, color });
      }
      cancelForm();
    } finally {
      setBusy(false);
    }
  };

  const initiateDelete = (cat: Category) => {
    const count = expenseCountByCategory[cat.id] ?? 0;
    if (count === 0) {
      setBusy(true);
      onDelete(cat.id, null).finally(() => setBusy(false));
      return;
    }

    const otherDefault =
      categories.find((c) => c.id !== cat.id && c.name === 'Other' && !c.is_archived) ??
      categories.find((c) => c.id !== cat.id && !c.is_archived) ??
      categories.find((c) => c.id !== cat.id);

    setDeletingCategory(cat);
    setReassignTargetId(otherDefault?.id ?? '');
  };

  const confirmDeleteWithReassign = async () => {
    if (!deletingCategory || !reassignTargetId) return;
    setBusy(true);
    try {
      await onDelete(deletingCategory.id, reassignTargetId);
      setDeletingCategory(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDrop = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const next = [...categories];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDraggedIndex(null);
    setDragOverIndex(null);
    onReorder(next.map((c) => c.id));
  };

  const showForm = isAdding || editingId !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Manage Categories"
        className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Manage Categories</h2>
            <p className="text-xs text-slate-500">Add, customize, archive, or safely reassign categories</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Delete Safety Reassignment Prompt */}
          {deletingCategory && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                <div className="flex-1 space-y-3">
                  <p className="text-sm font-medium text-amber-950">
                    "{deletingCategory.name}" has{' '}
                    {expenseCountByCategory[deletingCategory.id] ?? 0} existing expense(s).
                  </p>
                  <p className="text-xs text-amber-800">
                    Reassign those expenses to another category before deleting so your monthly totals stay intact:
                  </p>
                  <select
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(e.target.value)}
                    className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                  >
                    {categories
                      .filter((c) => c.id !== deletingCategory.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.is_archived ? '(Archived)' : ''}
                        </option>
                      ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || !reassignTargetId}
                      onClick={confirmDeleteWithReassign}
                      className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      Reassign & Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCategory(null)}
                      className="rounded-xl bg-white px-3.5 py-2 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add / Edit Form */}
          {showForm ? (
            <form onSubmit={handleSaveForm} className="mb-5 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {isAdding ? 'New Category' : 'Edit Category'}
                </h3>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Coffee, Subscriptions"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Color</span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      className={`h-7 w-7 rounded-full transition ${
                        color === hex ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Icon</span>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
                  {AVAILABLE_ICON_NAMES.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setIcon(iconName)}
                      className={`flex h-9 items-center justify-center rounded-xl border transition ${
                        icon === iconName
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-slate-200 bg-white hover:bg-slate-100'
                      }`}
                      title={iconName}
                    >
                      <CategoryIcon name={iconName} color={color} size={17} />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isAdding ? 'Create Category' : 'Save Changes'}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={startAdd}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-700"
            >
              <Plus size={16} />
              Add Custom Category
            </button>
          )}

          {/* Category List */}
          <div className="divide-y divide-slate-100">
            {categories.map((cat, idx) => {
              const count = expenseCountByCategory[cat.id] ?? 0;
              const isDragging = draggedIndex === idx;
              const isDragOver = dragOverIndex === idx && draggedIndex !== idx;
              return (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', cat.id);
                    setDraggedIndex(idx);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`flex cursor-grab items-center justify-between py-3 transition active:cursor-grabbing ${
                    isDragging ? 'opacity-40' : ''
                  } ${isDragOver ? 'border-t-2 border-indigo-500 bg-indigo-50/40' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <GripVertical size={16} className="shrink-0 text-slate-300" />
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${cat.color}1F` }}
                    >
                      <CategoryIcon name={cat.icon} color={cat.color} size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            cat.is_archived ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {cat.name}
                        </span>
                        {cat.is_archived && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                            Archived
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {count} {count === 1 ? 'expense' : 'expenses'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit category"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdate(cat.id, { is_archived: !cat.is_archived })}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title={cat.is_archived ? 'Restore category' : 'Archive category'}
                    >
                      {cat.is_archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                    </button>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => initiateDelete(cat)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete category"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
