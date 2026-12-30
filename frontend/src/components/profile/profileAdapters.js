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

export function getProfileCompletion(profile) {
  const skills = Array.isArray(profile?.skills) ? profile.skills.filter(Boolean) : [];
  const preferredRolesRaw = profile?.preferred_roles ?? profile?.preferredRoles;
  const preferredRoles = Array.isArray(preferredRolesRaw)
    ? preferredRolesRaw.filter(Boolean)
    : [];
  const preferredLocation = String(
    profile?.preferred_location ?? profile?.preferredLocation ?? ''
  ).trim();
  const education = Array.isArray(profile?.education) ? profile.education : [];
  const experience = Array.isArray(profile?.experience) ? profile.experience : [];
  const projects = Array.isArray(profile?.projects) ? profile.projects : [];

  const sections = [
    { key: 'skills', label: 'Technical Skills', filled: skills.length > 0 },
    { key: 'preferred_roles', label: 'Preferred Roles', filled: preferredRoles.length > 0 },
    { key: 'preferred_location', label: 'Preferred Location', filled: Boolean(preferredLocation) },
    { key: 'education', label: 'Education', filled: education.length > 0 },
    { key: 'experience', label: 'Experience', filled: experience.length > 0 },
    { key: 'projects', label: 'Projects', filled: projects.length > 0 },
  ];

  const completedFields = sections.filter((s) => s.filled);
  const missingFields = sections.filter((s) => !s.filled);
  const totalCount = sections.length;
  const completedCount = completedFields.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return {
    completedCount,
    totalCount,
    percentage,
    completedFields,
    missingFields,
    sections,
  };
}

function mergeUniqueStrings(existing, incoming) {
  const result = [...existing];
  const seen = new Set(existing.map((item) => item.trim().toLowerCase()));
  let added = 0;

  for (const raw of incoming || []) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
      added += 1;
    }
  }
  return { items: result, added };
}

function mergeUniqueRecords(existing, incoming, keyFn) {
  const result = [...existing];
  const seen = new Set(existing.map((item) => keyFn(item).toLowerCase()));
  let added = 0;

  for (const item of incoming || []) {
    const key = keyFn(item).toLowerCase();
    if (!key.trim() || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
    added += 1;
  }
  return { items: result, added };
}

export function mergeExtractedProfileIntoDraft(baseDraft, extractedProfile, mode = 'merge') {
  if (!baseDraft || !extractedProfile) {
    return { nextDraft: baseDraft, changes: [], updatedSections: [] };
  }

  const fillOnly = mode === 'fill_empty';
  const incomingSkills = Array.isArray(extractedProfile.skills) ? extractedProfile.skills : [];
  const incomingRoles = Array.isArray(extractedProfile.preferred_roles)
    ? extractedProfile.preferred_roles
    : [];
  const incomingLocation = String(extractedProfile.preferred_location || '').trim();
  const incomingEducation = normalizeEducationList(extractedProfile.education);
  const incomingExperience = normalizeExperienceList(extractedProfile.experience);
  const incomingProjects = normalizeProjectsList(extractedProfile.projects);

  const changes = [];
  const updatedSections = new Set();

  // Skills
  let skills = baseDraft.skills;
  if (!fillOnly || baseDraft.skills.length === 0) {
    const merged = mergeUniqueStrings(baseDraft.skills, incomingSkills);
    skills = merged.items;
    if (merged.added > 0) {
      changes.push(`Added ${merged.added} skill${merged.added === 1 ? '' : 's'}`);
      updatedSections.add('skills');
    }
  }

  // Preferred Roles
  let preferredRoles = baseDraft.preferredRoles;
  if (!fillOnly || baseDraft.preferredRoles.length === 0) {
    const merged = mergeUniqueStrings(baseDraft.preferredRoles, incomingRoles);
    preferredRoles = merged.items;
    if (merged.added > 0) {
      changes.push(
        `Added ${merged.added} preferred role${merged.added === 1 ? '' : 's'}`
      );
      updatedSections.add('skills');
    }
  }

  // Preferred Location
  let preferredLocation = baseDraft.preferredLocation;
  if (!baseDraft.preferredLocation.trim() && incomingLocation) {
    preferredLocation = incomingLocation;
    changes.push(`Set preferred location to "${incomingLocation}"`);
    updatedSections.add('skills');
  }

  // Education
  let education = baseDraft.education;
  if ((!fillOnly || baseDraft.education.length === 0) && incomingEducation.length > 0) {
    const merged = mergeUniqueRecords(
      baseDraft.education,
      incomingEducation,
      (e) => `${e.degree}|${e.institution}`
    );
    education = merged.items;
    if (merged.added > 0) {
      changes.push(`Added ${merged.added} education record${merged.added === 1 ? '' : 's'}`);
      updatedSections.add('education');
    }
  }

  // Experience
  let experience = baseDraft.experience;
  if ((!fillOnly || baseDraft.experience.length === 0) && incomingExperience.length > 0) {
    const merged = mergeUniqueRecords(
      baseDraft.experience,
      incomingExperience,
      (e) => `${e.role}|${e.organization}`
    );
    experience = merged.items;
    if (merged.added > 0) {
      changes.push(
        `Added ${merged.added} experience record${merged.added === 1 ? '' : 's'}`
      );
      updatedSections.add('experience');
    }
  }

  // Projects
  let projects = baseDraft.projects;
  if ((!fillOnly || baseDraft.projects.length === 0) && incomingProjects.length > 0) {
    const merged = mergeUniqueRecords(
      baseDraft.projects,
      incomingProjects,
      (p) => p.name
    );
    projects = merged.items;
    if (merged.added > 0) {
      changes.push(`Added ${merged.added} project${merged.added === 1 ? '' : 's'}`);
      updatedSections.add('projects');
    }
  }

  return {
    nextDraft: {
      ...baseDraft,
      skills,
      preferredRoles,
      preferredLocation,
      education,
      experience,
      projects,
    },
    changes,
    updatedSections: Array.from(updatedSections),
  };
}
