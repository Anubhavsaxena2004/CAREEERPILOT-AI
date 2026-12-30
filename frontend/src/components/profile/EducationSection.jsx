import { useState } from 'react';
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';

import { Alert, Button, Card } from '../UI';

const EMPTY_FORM = {
  degree: '',
  institution: '',
  year: '',
  cgpa: '',
  details: '',
};

export default function EducationSection({ items, onChange }) {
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
    setForm({ ...EMPTY_FORM, ...items[index] });
    setEditingIndex(index);
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!form.degree.trim() || !form.institution.trim()) {
      setFormError('Degree and Institution are required.');
      return;
    }
    const clean = {
      degree: form.degree.trim(),
      institution: form.institution.trim(),
      year: form.year.trim(),
      cgpa: form.cgpa.trim(),
      details: form.details.trim(),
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
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#101010]">Education</h3>
            <p className="text-xs text-[#777777]">Academic degrees, institutions, and grades.</p>
          </div>
        </div>
        {!formOpen && (
          <Button type="button" variant="secondary" size="sm" onClick={openAdd}>
            <Plus className="w-4 h-4" /> Add Education
          </Button>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSaveItem}
          className="mb-5 p-4 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] space-y-3"
        >
          <h4 className="text-sm font-semibold text-[#080808]">
            {editingIndex !== null ? 'Edit Education' : 'Add Education'}
          </h4>
          {formError && <Alert type="error">{formError}</Alert>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">Degree *</label>
              <input
                type="text"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                placeholder="B.Tech Computer Science and Engineering (AI)"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Institution *
              </label>
              <input
                type="text"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="e.g. BBDU"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Graduation Year
              </label>
              <input
                type="text"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                placeholder="e.g. 2029"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                CGPA / Percentage
              </label>
              <input
                type="text"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                placeholder="e.g. 8.5 CGPA or 85%"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#080808] mb-1">
              Additional Details
            </label>
            <input
              type="text"
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="Relevant coursework, honors, or academic status"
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
              {editingIndex !== null ? 'Update Education' : 'Save Education'}
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-[#777777] py-6 text-center border border-dashed border-[#D8D8D8] rounded-[12px]">
          No education records added yet. Click &ldquo;Add Education&rdquo; to get started.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((edu, index) => (
            <div
              key={`${edu.degree}-${index}`}
              className="p-4 rounded-[12px] border border-[#EEEEEE] bg-[#F8F8F8] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div>
                <h4 className="text-sm font-semibold text-[#080808]">{edu.degree}</h4>
                <p className="text-sm text-[#24752C] font-medium mt-0.5">{edu.institution}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#777777] mt-1.5">
                  {edu.year && <span>Graduation: {edu.year}</span>}
                  {edu.cgpa && <span>CGPA / Score: {edu.cgpa}</span>}
                </div>
                {edu.details && <p className="text-xs text-[#777777] mt-1.5">{edu.details}</p>}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(index)}
                  aria-label={`Edit ${edu.degree}`}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange(items.filter((_, idx) => idx !== index))}
                  className="text-[#080808] hover:bg-[#EEEEEE]"
                  aria-label={`Delete ${edu.degree}`}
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
