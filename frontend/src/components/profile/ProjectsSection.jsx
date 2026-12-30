import { useState } from 'react';
import { ExternalLink, FolderGit2, Github, Pencil, Plus, Trash2 } from 'lucide-react';

import { Alert, Badge, Button, Card } from '../UI';

const EMPTY_FORM = {
  name: '',
  summary: '',
  technologiesText: '',
  github_url: '',
  live_url: '',
};

export default function ProjectsSection({ items, onChange }) {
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
      name: target.name || '',
      summary: target.summary || '',
      technologiesText: (target.technologies || []).join(', '),
      github_url: target.github_url || '',
      live_url: target.live_url || '',
    });
    setEditingIndex(index);
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.summary.trim()) {
      setFormError('Project Name and Project Summary are required.');
      return;
    }
    const technologies = form.technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const clean = {
      name: form.name.trim(),
      summary: form.summary.trim(),
      technologies,
      github_url: form.github_url.trim(),
      live_url: form.live_url.trim(),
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
            <FolderGit2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#101010]">Projects</h3>
            <p className="text-xs text-[#777777]">
              Key engineering projects highlighted in your outreach and matching.
            </p>
          </div>
        </div>
        {!formOpen && (
          <Button type="button" variant="secondary" size="sm" onClick={openAdd}>
            <Plus className="w-4 h-4" /> Add Project
          </Button>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSaveItem}
          className="mb-5 p-4 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] space-y-3"
        >
          <h4 className="text-sm font-semibold text-[#080808]">
            {editingIndex !== null ? 'Edit Project' : 'Add Project'}
          </h4>
          {formError && <Alert type="error">{formError}</Alert>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Project Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. CareerPilot AI"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Technologies Used (comma-separated)
              </label>
              <input
                type="text"
                value={form.technologiesText}
                onChange={(e) => setForm({ ...form, technologiesText: e.target.value })}
                placeholder="Python, Django, React.js, SQLite"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#080808] mb-1">
              Project Summary *
            </label>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Describe what the project does and your contribution"
              className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                GitHub URL (optional)
              </label>
              <input
                type="url"
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                placeholder="https://github.com/username/repo"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#080808] mb-1">
                Live Demo URL (optional)
              </label>
              <input
                type="url"
                value={form.live_url}
                onChange={(e) => setForm({ ...form, live_url: e.target.value })}
                placeholder="https://demo.example.com"
                className="w-full rounded-[12px] border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
            </div>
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
              {editingIndex !== null ? 'Update Project' : 'Save Project'}
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-[#777777] py-6 text-center border border-dashed border-[#D8D8D8] rounded-[12px]">
          No projects added yet. Click &ldquo;Add Project&rdquo; to showcase your work.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((proj, index) => (
            <div
              key={`${proj.name}-${index}`}
              className="p-4 rounded-[12px] border border-[#EEEEEE] bg-[#F8F8F8] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#080808]">{proj.name}</h4>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(index)}
                      className="p-1 text-[#777777] hover:text-[#245C28]"
                      aria-label={`Edit ${proj.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(items.filter((_, idx) => idx !== index))}
                      className="p-1 text-[#777777] hover:text-[#080808]"
                      aria-label={`Delete ${proj.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#777777] mt-1">{proj.summary}</p>
                {proj.technologies?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {proj.technologies.map((tech) => (
                      <Badge key={tech} tone="emerald">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {(proj.github_url || proj.live_url) && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EEEEEE] text-xs">
                  {proj.github_url && (
                    <a
                      href={proj.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#080808] hover:text-[#245C28]"
                    >
                      <Github className="w-3.5 h-3.5" /> GitHub
                    </a>
                  )}
                  {proj.live_url && (
                    <a
                      href={proj.live_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#080808] hover:text-[#245C28]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Live Demo
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
