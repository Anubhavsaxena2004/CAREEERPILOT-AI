import { useState } from 'react';
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';

import { Alert, Button, Card } from '../UI';

const EMPTY_FORM = {
  role: '',
  organization: '',
  start_date: '',
  end_date: '',
  description: '',
  responsibilitiesText: '',
};

export default function ExperienceSection({ items, onChange }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditingIndex(null);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (index) => {
    const target = items[index];
    setForm({
      role: target.role || '',
      organization: target.organization || '',
      start_date: target.start_date || '',
      end_date: target.end_date || '',
      description: target.description || '',
      responsibilitiesText: (target.responsibilities || []).join('\n'),
    });
    setEditingIndex(index);
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!form.role.trim() || !form.organization.trim()) {
      setFormError('Job Role and Organization are required.');
      return;
    }
    const responsibilities = form.responsibilitiesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const clean = {
      role: form.role.trim(),
      organization: form.organization.trim(),
      start_date: form.start_date.trim(),
      end_date: form.end_date.trim(),
      description: form.description.trim(),
      responsibilities,
    };

    if (editingIndex !== null) {
      onChange(items.map((item, idx) => (idx === editingIndex ? clean : item)));
    } else {
      onChange([...items, clean]);
    }
    setFormOpen(false);
    setEditingIndex(null);
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#EAF9E1] text-[#245C28] flex items-center justify-center">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#101010]">Experience</h3>
            <p className="text-xs text-[#777777]">Internships, roles, and practical engineering work.</p>
          </div>
        </div>
        {!formOpen && (
          <Button type="button" variant="secondary" size="sm" onClick={openAdd}>
            <Plus className="w-4 h-4" /> Add Experience
          </Button>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSaveItem}
          className="mb-5 p-4 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] space-y-3"
        >
          <h4 className="text-sm font-semibold text-[#080808]">
            {editingIndex !== null ? 'Edit Experience' : 'Add Experience'}
          </h4>
          {formError && <Alert type="error">{formError}</Alert>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">Job Role *</label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="e.g. Social Media Intern"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Organization *
              </label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                placeholder="e.g. Digital Growth Studio"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">Start Date</label>
              <input
                type="text"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                placeholder="e.g. May 2025"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">End Date</label>
              <input
                type="text"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                placeholder="e.g. Aug 2025 or Present"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#080808] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief overview of your role and impact"
              className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#080808] mb-1">
              Responsibilities (one per line)
            </label>
            <textarea
              rows={3}
              value={form.responsibilitiesText}
              onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
              placeholder="Built REST APIs with Django&#10;Collaborated with frontend team"
              className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setFormOpen(false);
                setEditingIndex(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              {editingIndex !== null ? 'Update Experience' : 'Save Experience'}
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-[#777777] py-6 text-center border border-dashed border-[#D8D8D8] rounded-[12px]">
          No experience records added yet. Click &ldquo;Add Experience&rdquo; to add an internship or role.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((exp, index) => (
            <div
              key={`${exp.role}-${index}`}
              className="p-4 rounded-[12px] border border-[#EEEEEE] bg-[#F8F8F8] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div>
                  <h4 className="text-sm font-semibold text-[#080808]">{exp.role}</h4>
                  <p className="text-sm text-[#24752C] font-medium">{exp.organization}</p>
                  {(exp.start_date || exp.end_date) && (
                    <p className="text-xs text-[#777777] mt-0.5">
                      {exp.start_date || 'Start'} — {exp.end_date || 'Present'}
                    </p>
                  )}
                </div>
                {exp.description && <p className="text-sm text-[#777777]">{exp.description}</p>}
                {exp.responsibilities?.length > 0 && (
                  <ul className="list-disc list-inside text-xs text-[#777777] space-y-0.5 pt-1">
                    {exp.responsibilities.map((r, rIdx) => (
                      <li key={rIdx}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(index)}
                  aria-label={`Edit ${exp.role}`}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange(items.filter((_, idx) => idx !== index))}
                  className="text-[#080808] hover:bg-[#EEEEEE]"
                  aria-label={`Delete ${exp.role}`}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
