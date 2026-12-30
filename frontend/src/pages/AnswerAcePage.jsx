import { useEffect, useState } from 'react';
import { Award, CheckCircle2, HelpCircle, MessageSquare, RefreshCw, Sparkles } from 'lucide-react';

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
  answerAceService,
  extractErrorMessage,
  profileService,
} from '../services/api';

export default function AnswerAcePage() {
  const [targetRole, setTargetRole] = useState('Full Stack Developer Intern');
  const [category, setCategory] = useState('Behavioral');
  const [experienceLevel, setExperienceLevel] = useState('Entry Level');

  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([profileService.get(), answerAceService.listSessions()])
      .then(([profRes, sessRes]) => {
        if (!active) return;
        if (profRes.status === 'fulfilled' && profRes.value.preferred_roles?.length) {
          setTargetRole(profRes.value.preferred_roles[0]);
        }
        if (sessRes.status === 'fulfilled') {
          setHistory(sessRes.value.results || []);
        }
      })
      .finally(() => active && setLoadingInit(false));
    return () => {
      active = false;
    };
  }, []);

  const handleGenerateQuestion = async (e) => {
    if (e) e.preventDefault();
    if (generating) return;
    setError('');
    setGenerating(true);
    try {
      const created = await answerAceService.generateQuestion({
        target_role: targetRole.trim(),
        category,
        experience_level: experienceLevel,
      });
      setSession(created);
      setAnswer('');
      setHistory((prev) => [created, ...prev]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate interview question.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!session || evaluating) return;
    if (answer.trim().length < 10) {
      setError('Please write at least 10 characters so AnswerAce can evaluate your answer.');
      return;
    }
    setError('');
    setEvaluating(true);
    try {
      const updated = await answerAceService.evaluate({
        session_id: session.id,
        user_answer: answer.trim(),
      });
      setSession(updated);
      setHistory((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to evaluate your answer.'));
    } finally {
      setEvaluating(false);
    }
  };

  if (loadingInit) return <LoadingSpinner label="Loading AnswerAce..." />;

  const evaluation = session?.evaluation && Object.keys(session.evaluation).length > 0 ? session.evaluation : null;
  const scoredSessions = history.filter((h) => typeof h.score === 'number');
  const avgScore =
    scoredSessions.length > 0
      ? Math.round(scoredSessions.reduce((acc, s) => acc + s.score, 0) / scoredSessions.length)
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AnswerAce"
        description="Practice real interview questions, receive STAR & technical feedback, and improve truthfully."
        actions={
          avgScore !== null && (
            <Badge tone="lime">
              Avg Score: {avgScore}/100 ({scoredSessions.length} evaluated)
            </Badge>
          )
        }
      />

      {error && <Alert type="error">{error}</Alert>}

      <Card className="p-4 sm:p-6 rounded-[24px] border-[#EAEAEA]">
        <form onSubmit={handleGenerateQuestion} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Target Job Role *
            </label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] bg-white px-3 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            >
              <option value="Technical">Technical</option>
              <option value="Behavioral">Behavioral (STAR)</option>
              <option value="Situational">Situational</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full rounded-[16px] border border-[#EAEAEA] bg-white px-3 py-2.5 text-sm focus:border-[#287A3D] focus:outline-none"
            >
              <option value="Entry Level">Entry Level / Intern</option>
              <option value="Mid Level">Mid Level</option>
              <option value="Senior">Senior</option>
            </select>
          </div>
          <Button type="submit" disabled={generating} className="w-full md:w-auto rounded-[14px]">
            <Sparkles className="w-4 h-4" />
            {generating ? 'Generating...' : session ? 'New Question' : 'Generate Question'}
          </Button>
        </form>
      </Card>

      {session ? (
        <div className="space-y-5">
          <div className="bg-[#111A14] text-white rounded-[24px] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <Badge tone="lime">
                {session.category} • {session.experience_level}
              </Badge>
              <span className="text-xs text-white/70">Attempts: {session.attempts_count}</span>
            </div>
            <p className="text-base sm:text-lg font-semibold leading-relaxed break-words">{session.question}</p>
          </div>

          <Card className="p-4 sm:p-6 rounded-[24px]">
            <form onSubmit={handleEvaluate} className="space-y-4">
              <label className="block text-sm font-semibold text-[#171717]">
                Your Answer
              </label>
              <textarea
                rows={6}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your real experience or technical explanation here..."
                className="w-full rounded-[16px] border border-[#EAEAEA] p-3.5 sm:p-4 text-sm focus:border-[#287A3D] focus:outline-none"
              />
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <span className="text-xs text-[#858585]">
                  AnswerAce never invents fake metrics or experiences — it refines your actual facts.
                </span>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleGenerateQuestion()}
                    disabled={generating}
                    className="w-full sm:w-auto"
                  >
                    <RefreshCw className="w-4 h-4" /> Another Question
                  </Button>
                  <Button type="submit" disabled={evaluating} className="w-full sm:w-auto rounded-[14px]">
                    <CheckCircle2 className="w-4 h-4" />
                    {evaluating ? 'Evaluating...' : 'Evaluate My Answer'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>

          {evaluation && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-5 rounded-[24px] flex flex-col items-center justify-center text-center bg-[#EAF8E3] border-[#C8F5A8]">
                  <Award className="w-7 h-7 text-[#287A3D] mb-1" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#287A3D]">
                    Answer Score
                  </p>
                  <p className="text-4xl font-bold text-[#111A14] mt-1">{session.score}/100</p>
                </Card>

                <Card className="p-5 rounded-[24px]">
                  <h3 className="text-sm font-bold text-[#287A3D] mb-2">Strengths</h3>
                  <ul className="list-disc list-inside text-xs text-[#171717] space-y-1">
                    {(evaluation.strengths || []).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-5 rounded-[24px]">
                  <h3 className="text-sm font-bold text-[#171717] mb-2">Weak Points & Gaps</h3>
                  <ul className="list-disc list-inside text-xs text-[#858585] space-y-1">
                    {[...(evaluation.weak_points || []), ...(evaluation.missing_information || [])].map(
                      (w, i) => (
                        <li key={i}>{w}</li>
                      )
                    )}
                  </ul>
                </Card>
              </div>

              {evaluation.star_analysis && (
                <Card className="p-5 rounded-[24px]">
                  <h3 className="text-sm font-bold text-[#171717] mb-3">STAR Framework Analysis</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {['situation', 'task', 'action', 'result'].map((key) => (
                      <div key={key} className="p-3 rounded-[16px] bg-[#F7F7F7] border border-[#EAEAEA]">
                        <p className="text-xs font-bold uppercase text-[#287A3D]">{key}</p>
                        <p className="text-xs text-[#171717] mt-1">{evaluation.star_analysis[key]}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="p-5 rounded-[24px]">
                  <h3 className="text-sm font-bold text-[#171717] mb-2">Your Original Answer</h3>
                  <p className="text-xs text-[#858585] whitespace-pre-line">{session.user_answer}</p>
                </Card>
                <Card className="p-5 rounded-[24px] bg-[#EAF8E3]/60 border-[#C8F5A8]">
                  <h3 className="text-sm font-bold text-[#287A3D] mb-2">
                    Improved Truthful Sample Answer
                  </h3>
                  <p className="text-xs text-[#171717] whitespace-pre-line">
                    {evaluation.improved_answer}
                  </p>
                </Card>
              </div>
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          icon={HelpCircle}
          title="Ready to practice"
          description="Select your target role and category above, then click Generate Question."
        />
      )}

      {history.length > 0 && (
        <Card className="p-6 rounded-[24px]">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-[#287A3D]" />
            <h3 className="text-base font-bold text-[#171717]">Previous Practice Sessions</h3>
          </div>
          <div className="divide-y divide-[#EAEAEA]">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717] truncate">{item.question}</p>
                  <p className="text-xs text-[#858585]">
                    {item.target_role} • {item.category}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof item.score === 'number' && (
                    <Badge tone="lime">{item.score}/100</Badge>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSession(item);
                      setAnswer(item.user_answer || '');
                    }}
                  >
                    Resume
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
