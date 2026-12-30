import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, UserCheck } from 'lucide-react';

import { Badge, Card } from '../UI';
import { getProfileCompletion } from './profileAdapters';

export default function ProfileCompletionCard({
  profile,
  actionTo = '',
  actionLabel = 'Complete Profile',
  className = '',
}) {
  const { completedCount, totalCount, percentage, missingFields, sections } =
    getProfileCompletion(profile);
  const isComplete = percentage === 100;

  return (
    <Card className={`p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 bg-[#EAF9E1] text-[#245C28] border border-[#C8F5A8]">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#101010]">
              Candidate Profile Completion
            </h2>
            <p className="text-sm text-[#777777] mt-0.5">
              {completedCount} of {totalCount} profile sections filled
            </p>
          </div>
        </div>

        <Badge tone={isComplete ? 'lime' : 'emerald'}>{percentage}% Complete</Badge>
      </div>

      <div className="mt-4">
        <div
          role="progressbar"
          aria-label="Candidate profile completion"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-full rounded-full bg-[#F8F8F8] overflow-hidden border border-[#EEEEEE]"
        >
          <div
            className="h-full rounded-full transition-all duration-300 bg-[#B4F87C]"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Profile section status">
        {sections.map((section) => (
          <span
            key={section.key}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              section.filled
                ? 'bg-[#EAF9E1] text-[#245C28] border-[#C8F5A8]'
                : 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE]'
            }`}
          >
            {section.filled ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#245C28] shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-[#888888] shrink-0" aria-hidden="true" />
            )}
            <span>{section.label}</span>
          </span>
        ))}
      </div>

      {!isComplete && (
        <div className="mt-4 pt-4 border-t border-[#EEEEEE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#777777]">
            <span className="font-semibold text-[#080808]">Missing:</span>{' '}
            {missingFields.map((f) => f.label).join(', ')}
          </p>
          {actionTo && (
            <Link
              to={actionTo}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[12px] text-xs font-semibold bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245C28] focus-visible:ring-offset-2 shrink-0"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
