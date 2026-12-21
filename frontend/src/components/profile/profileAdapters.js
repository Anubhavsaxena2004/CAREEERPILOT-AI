/**
 * Adapters converting backend JSON arrays <-> structured Candidate Profile UI objects.
 * Preserves full compatibility with existing Django JSONField schemas.
 */

export function normalizeEducationList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      degree: item.degree || '',
      institution: item.institution || item.school || '',
      year: item.year || item.graduation_year || '',
      cgpa: item.cgpa || item.percentage || '',
      details: item.details || item.status || '',
    }));
}

export function serializeEducationList(items) {
  return items.map((item) => {
    const out = {
      degree: item.degree.trim(),
      institution: item.institution.trim(),
    };
    if (item.year?.trim()) out.year = item.year.trim();
    if (item.cgpa?.trim()) out.cgpa = item.cgpa.trim();
    if (item.details?.trim()) out.details = item.details.trim();
    return out;
  });
}

export function normalizeExperienceList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      role: item.role || item.title || '',
      organization: item.organization || item.company || '',
      start_date: item.start_date || '',
      end_date: item.end_date || '',
      description: item.description || item.summary || '',
      responsibilities: Array.isArray(item.responsibilities)
        ? item.responsibilities.filter(Boolean)
        : typeof item.responsibilities === 'string' && item.responsibilities.trim()
        ? item.responsibilities.split('\n').map((s) => s.trim()).filter(Boolean)
        : [],
    }));
}

export function serializeExperienceList(items) {
  return items.map((item) => {
    const out = {
      role: item.role.trim(),
      organization: item.organization.trim(),
    };
    if (item.start_date?.trim()) out.start_date = item.start_date.trim();
    if (item.end_date?.trim()) out.end_date = item.end_date.trim();
    if (item.description?.trim()) out.description = item.description.trim();
    if (Array.isArray(item.responsibilities) && item.responsibilities.length > 0) {
      out.responsibilities = item.responsibilities;
    }
    return out;
  });
}

export function normalizeProjectsList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      name: item.name || item.title || '',
      summary: item.summary || item.description || '',
      technologies: Array.isArray(item.technologies)
        ? item.technologies.filter(Boolean)
        : typeof item.technologies === 'string' && item.technologies.trim()
        ? item.technologies.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      github_url: item.github_url || item.github || '',
      live_url: item.live_url || item.live || '',
    }));
}

export function serializeProjectsList(items) {
  return items.map((item) => {
    const out = {
      name: item.name.trim(),
      summary: item.summary.trim(),
    };
    if (Array.isArray(item.technologies) && item.technologies.length > 0) {
      out.technologies = item.technologies;
    }
    if (item.github_url?.trim()) out.github_url = item.github_url.trim();
    if (item.live_url?.trim()) out.live_url = item.live_url.trim();
    return out;
  });
}
