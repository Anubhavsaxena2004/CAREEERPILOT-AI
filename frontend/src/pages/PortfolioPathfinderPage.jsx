import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Compass,
  Copy,
  Layers,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import {
  extractErrorMessage,
  pathfinderService,
  profileService,
} from '../services/api';

function csvToList(str) {
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function PortfolioPathfinderPage() {
  const [currentSkillsText, setCurrentSkillsText] = useState('');
  const [learnSkillsText, setLearnSkillsText] = useState('Docker, Redis, System Design');
  const [targetRole, setTargetRole] = useState('Full Stack Developer Intern');
  const [experienceLevel, setExperienceLevel] = useState('Entry Level');
  const [interestsText, setInterestsText] = useState('Developer Tools, AI Automation');

  const [ideas, setIdeas] = useState([]);
  const [previousTitles, setPreviousTitles] = useState([]);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [blueprint, setBlueprint] = useState(null);
  const [savedProjects, setSavedProjects] = useState([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [loadingBlueprint, setLoadingBlueprint] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedReadme, setCopiedReadme] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([profileService.get(), pathfinderService.listSaved()])
      .then(([profRes, savedRes]) => {
        if (!active) return;
        if (profRes.status === 'fulfilled') {
          const p = profRes.value;
          if (p.skills?.length) setCurrentSkillsText(p.skills.join(', '));
          if (p.preferred_roles?.length) setTargetRole(p.preferred_roles[0]);
        }
        if (savedRes.status === 'fulfilled') {
          setSavedProjects(savedRes.value.results || []);
        }
      })
      .finally(() => active && setLoadingInit(false));
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    if (generating) return;
    setError('');
    setSuccess('');
    setGenerating(true);
    setSelectedIdea(null);
    setBlueprint(null);
    try {
      const excluded = Array.from(
        new Set([...previousTitles, ...ideas.map((i) => i.title).filter(Boolean)])
      );
      const data = await pathfinderService.generate({
        current_skills: csvToList(currentSkillsText),
        learn_skills: csvToList(learnSkillsText),
        target_role: targetRole.trim(),
        experience_level: experienceLevel,
        interests: csvToList(interestsText),
        excluded_titles: excluded,
      });
      const nextIdeas = data.projects || [];
      setIdeas(nextIdeas);
      setPreviousTitles(
        Array.from(new Set([...excluded, ...nextIdeas.map((i) => i.title).filter(Boolean)]))
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate project ideas.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectProject = async (idea) => {
    setSelectedIdea(idea);
    setBlueprint(null);
    setLoadingBlueprint(true);
    setError('');
    try {
      const data = await pathfinderService.blueprint({
        project: idea,
        current_skills: csvToList(currentSkillsText),
        target_role: targetRole.trim(),
      });
      setBlueprint(data.blueprint);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate project blueprint.'));
    } finally {
      setLoadingBlueprint(false);
    }
  };

  const handleSaveProject = async () => {
    if (!selectedIdea || !blueprint) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const saved = await pathfinderService.save({
        title: selectedIdea.title,
        description: selectedIdea.description,
        problem_solved: selectedIdea.problem_solved || '',
        tech_stack: selectedIdea.tech_stack || [],
        difficulty: selectedIdea.difficulty || 'Intermediate',
        skills_demonstrated: selectedIdea.skills_demonstrated || [],
        estimated_time: selectedIdea.estimated_time || '',
        portfolio_impact: selectedIdea.portfolio_impact || '',
        target_role: targetRole.trim(),
        blueprint,
      });
      setSavedProjects((prev) => [saved, ...prev]);
      setSuccess(`Saved "${saved.title}" to your Portfolio Pathfinder library.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save project blueprint.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyReadme = async () => {
    if (!blueprint?.readme_starter) return;
    await navigator.clipboard.writeText(blueprint.readme_starter);
    setCopiedReadme(true);
    setTimeout(() => setCopiedReadme(false), 2000);
  };

  const handleDeleteSaved = async (id) => {
    try {
      await pathfinderService.remove(id);
      setSavedProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete saved project.'));
    }
  };

  if (loadingInit) return <LoadingSpinner label="Loading Portfolio Pathfinder..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Pathfinder"
        description="AI-guided project blueprints tailored to your skills and target engineering role."
        actions={
          ideas.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => handleGenerate()} disabled={generating}>
              <RefreshCw className="w-4 h-4" /> Regenerate Ideas
            </Button>
          )
        }
      />

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Card className="p-4 sm:p-6 rounded-[24px] border-[#EAEAEA]">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Current Skills
              </label>
              <input
                type="text"
                value={currentSkillsText}
                onChange={(e) => setCurrentSkillsText(e.target.value)}
                placeholder="Python, Django, React.js, SQL"
                className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Skills You Want to Learn
              </label>
              <input
                type="text"
                value={learnSkillsText}
                onChange={(e) => setLearnSkillsText(e.target.value)}
                placeholder="Docker, Redis, LangGraph"
                className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Target Job Role *
              </label>
              <input
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Full Stack Developer Intern"
                className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                  Experience Level
                </label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="w-full rounded-[16px] border border-[#EAEAEA] bg-white px-3 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Entry Level">Entry Level / Intern</option>
                  <option value="Intermediate">Intermediate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                  Areas of Interest
                </label>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="FinTech, AI, DevTools"
                  className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={generating} className="w-full sm:w-auto rounded-[14px]">
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Project Ideas...' : 'Generate Project Ideas'}
            </Button>
          </div>
        </form>
      </Card>

      {generating && <LoadingSpinner label="Designing personalized project ideas..." />}

      {ideas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ideas.map((idea, idx) => (
            <Card
              key={`${idea.title}-${idx}`}
              className={`p-5 rounded-[24px] transition-all border ${
                selectedIdea?.title === idea.title
                  ? 'border-[#287A3D] ring-2 ring-[#A7F36B]/60'
                  : 'border-[#EAEAEA] hover:border-[#287A3D]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="text-base font-bold text-[#171717]">{idea.title}</h2>
                <Badge tone="lime">{idea.difficulty}</Badge>
              </div>
              <p className="text-sm text-[#171717]/80 mb-2">{idea.description}</p>
              <p className="text-xs text-[#858585] mb-3">
                <strong className="text-[#171717]">Problem solved:</strong> {idea.problem_solved}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {(idea.tech_stack || []).map((tech) => (
                  <Badge key={tech} tone="primary">
                    {tech}
                  </Badge>
                ))}
              </div>

              <div className="text-xs text-[#858585] space-y-1 mb-4">
                <p>
                  <strong className="text-[#171717]">Estimated time:</strong> {idea.estimated_time}
                </p>
                <p>
                  <strong className="text-[#171717]">Portfolio impact:</strong> {idea.portfolio_impact}
                </p>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full rounded-[14px]"
                onClick={() => handleSelectProject(idea)}
              >
                <Layers className="w-4 h-4" /> View Full Blueprint
              </Button>
            </Card>
          ))}
        </div>
      )}

      {loadingBlueprint && <LoadingSpinner label="Building detailed engineering blueprint..." />}

      {selectedIdea && blueprint && (
        <div className="space-y-4">
          <div className="bg-[#111A14] text-white rounded-[24px] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <Badge tone="lime" className="mb-2">Project Blueprint</Badge>
              <h2 className="text-lg sm:text-xl font-bold break-words">{selectedIdea.title}</h2>
              <p className="text-sm text-white/80 mt-1 break-words">{blueprint.overview}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyReadme}
                className="w-full sm:w-auto rounded-[14px]"
              >
                {copiedReadme ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedReadme ? 'Copied README' : 'Copy README'}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveProject}
                disabled={saving}
                className="w-full sm:w-auto rounded-[14px]"
              >
                <Bookmark className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Project'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5 rounded-[24px]">
              <h3 className="text-sm font-bold text-[#171717] mb-3">Step-by-Step Roadmap</h3>
              <div className="space-y-3">
                {(blueprint.roadmap || []).map((phase, i) => (
                  <div key={i} className="p-3 rounded-[16px] bg-[#F7F7F7] border border-[#EAEAEA]">
                    <p className="text-xs font-bold text-[#287A3D]">{phase.phase}</p>
                    <ul className="list-disc list-inside text-xs text-[#171717] mt-1.5 space-y-1">
                      {(phase.tasks || []).map((t, j) => (
                        <li key={j}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 rounded-[24px] space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717] mb-2">Objectives & Milestones</h3>
                <ul className="list-disc list-inside text-xs text-[#171717] space-y-1">
                  {(blueprint.milestones || blueprint.objectives || []).map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>

              {blueprint.database_structure?.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-[#171717] mb-2">Database Structure</h3>
                  <div className="space-y-2">
                    {blueprint.database_structure.map((tbl, i) => (
                      <div key={i} className="p-2.5 rounded-[12px] bg-[#F7F7F7] text-xs">
                        <span className="font-semibold text-[#287A3D]">{tbl.table}:</span>{' '}
                        <span className="text-[#858585]">{(tbl.fields || []).join(', ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-[#171717] mb-1">Resume / Portfolio Summary</h3>
                <p className="text-xs text-[#171717] p-3 rounded-[12px] bg-[#EAF8E3] border border-[#C8F5A8]">
                  {blueprint.portfolio_description}
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}

      <Card className="p-4 sm:p-6 rounded-[24px]">
        <h3 className="text-base font-bold text-[#171717] mb-3">Saved Project Blueprints</h3>
        {savedProjects.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No saved blueprints yet"
            description="Generate project ideas above, inspect a blueprint, and save it to your library."
          />
        ) : (
          <div className="space-y-3">
            {savedProjects.map((proj) => (
              <div
                key={proj.id}
                className="p-4 rounded-[16px] bg-[#F7F7F7] border border-[#EAEAEA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-[#171717]">{proj.title}</h4>
                    <Badge tone="primary">{proj.difficulty}</Badge>
                  </div>
                  <p className="text-xs text-[#858585] mt-1">{proj.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedIdea(proj);
                      setBlueprint(proj.blueprint);
                    }}
                  >
                    Open
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteSaved(proj.id)}
                    aria-label={`Delete ${proj.title}`}
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
