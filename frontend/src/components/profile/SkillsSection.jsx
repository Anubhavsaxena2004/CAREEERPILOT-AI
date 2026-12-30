import { useState } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';

import { Button, Card } from '../UI';

function TagEditor({ label, items, onChange, placeholder, emptyText, tone = 'green' }) {
  const [newItem, setNewItem] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingValue, setEditingValue] = useState('');

  const toneClasses =
    tone === 'green'
      ? 'bg-[#EAF9E1] text-[#245C28] border-[#C8F5A8]'
      : 'bg-[#F8F8F8] text-[#080808] border-[#EEEEEE]';

  const handleAdd = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    if (!items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...items, trimmed]);
    }
    setNewItem('');
  };

  const handleSaveEdit = (index) => {
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    const updated = items.map((item, idx) => (idx === index ? trimmed : item));
    onChange(updated);
    setEditingIndex(null);
    setEditingValue('');
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2 mb-3">
        {items.length === 0 ? (
          <span className="text-xs text-[#888888]">{emptyText}</span>
        ) : (
          items.map((item, index) =>
            editingIndex === index ? (
              <div key={`${item}-${index}`} className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={editingValue}
                  onChange={(e) => setEditingValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveEdit(index);
                    }
                  }}
                  className="rounded-md border border-[#080808] px-2 py-1 text-xs focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => handleSaveEdit(index)}
                  className="p-1 text-[#245C28] hover:text-[#080808]"
                  aria-label="Save tag"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingIndex(null)}
                  className="p-1 text-[#777777] hover:text-[#080808]"
                  aria-label="Cancel edit"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span
                key={`${item}-${index}`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${toneClasses}`}
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingIndex(index);
                    setEditingValue(item);
                  }}
                  className="opacity-70 hover:opacity-100"
                  aria-label={`Edit ${item}`}
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, idx) => idx !== index))}
                  className="opacity-70 hover:opacity-100"
                  aria-label={`Remove ${item}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )
          )
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-[12px] border border-[#E5E5E5] px-3 py-1.5 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
        />
        <Button type="button" variant="secondary" size="sm" onClick={handleAdd}>
          <Plus className="w-3.5 h-3.5" /> Add
        </Button>
      </div>
    </div>
  );
}

export default function SkillsSection({
  skills,
  onSkillsChange,
  preferredRoles,
  onPreferredRolesChange,
  preferredLocation,
  onPreferredLocationChange,
}) {
  return (
    <Card className="p-6 space-y-6">
      <div>
        <h3 className="text-base font-semibold text-[#101010]">Skills & Career Preferences</h3>
        <p className="text-xs text-[#777777] mt-0.5">
          Manage your technical skills and target internship/job preferences.
        </p>
      </div>

      <TagEditor
        label="Technical Skills"
        items={skills}
        onChange={onSkillsChange}
        placeholder="Add a skill (e.g. Python, Django, React.js)"
        emptyText="No skills added yet."
        tone="green"
      />

      <TagEditor
        label="Preferred Roles"
        items={preferredRoles}
        onChange={onPreferredRolesChange}
        placeholder="Add a target role (e.g. Full Stack Developer Intern)"
        emptyText="No preferred roles added yet."
        tone="neutral"
      />

      <div>
        <label htmlFor="preferred-location" className="block text-sm font-medium text-[#080808] mb-1">
          Preferred Location
        </label>
        <input
          id="preferred-location"
          type="text"
          value={preferredLocation}
          onChange={(e) => onPreferredLocationChange(e.target.value)}
          placeholder="e.g. Remote / India"
          className="w-full rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
        />
      </div>
    </Card>
  );
}
