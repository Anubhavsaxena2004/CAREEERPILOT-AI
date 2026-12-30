import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  RotateCcw,
  Save,
  Upload,
  X,
} from 'lucide-react';

import { extractErrorMessage, resumeService } from '../../services/api';
import { Alert, Badge, Button, Card } from '../UI';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeImportSection({
  mergeMode,
  onMergeModeChange,
  onResumeExtracted,
  onDiscardResumeUpdates,
  onConfirmSave,
  resumeReview,
  hasUnsavedChanges,
  saving,
}) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [showRawText, setShowRawText] = useState(false);

  const validateAndSetFile = (candidate) => {
    if (!candidate) return;
    const isPdfType =
      candidate.type === 'application/pdf' ||
      candidate.name?.toLowerCase().endsWith('.pdf');
    if (!isPdfType) {
      setError('Please choose a valid PDF file (.pdf).');
      return;
    }
    if (candidate.size > MAX_FILE_BYTES) {
      setError('PDF exceeds the 5 MB limit. Please upload a smaller file.');
      return;
    }
    setError('');
    setFile(candidate);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF resume first.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const data = await resumeService.upload(file, { preview: true });
      onResumeExtracted(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload and extract PDF resume.'));
    } finally {
      setUploading(false);
    }
  };

  const extractionMethod = resumeReview?.extractedProfile?.extraction_method || 'heuristic';
  const warnings = resumeReview?.extractedProfile?.warnings || [];

  return (
    <Card id="resume-import" className="p-5 sm:p-6 scroll-mt-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-[12px] bg-[#EAF9E1] text-[#245C28] border border-[#C8F5A8] flex items-center justify-center shrink-0">
          <FileUp className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-[#101010]">
            Create profile through your resume
          </h3>
          <p className="text-xs text-[#777777] mt-0.5">
            Upload a PDF to fill fields, review updates below, and save.
          </p>
        </div>
      </div>

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      <form onSubmit={handleUpload} className="space-y-3.5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            validateAndSetFile(e.dataTransfer?.files?.[0]);
          }}
          className={`rounded-[12px] border-2 border-dashed p-4 sm:p-5 transition-colors ${
            dragActive
              ? 'border-[#245C28] bg-[#EAF9E1]/50'
              : 'border-[#D8D8D8] bg-[#F8F8F8]/60 hover:border-[#080808]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0">
              <div className="w-10 h-10 rounded-[12px] bg-white border border-[#EEEEEE] flex items-center justify-center text-[#080808] shrink-0">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-medium text-[#080808] block truncate">
                  {file ? file.name : 'Drop PDF resume or click to browse'}
                </span>
                <span className="text-xs text-[#777777] block mt-0.5">
                  {file ? `${formatBytes(file.size)} • Ready` : 'PDF up to 5 MB'}
                </span>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                aria-label="Choose PDF resume"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
              />
            </label>

            <div className="flex items-center gap-2 shrink-0">
              {file && (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setError('');
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                  className="p-2 rounded-[10px] text-[#777777] hover:text-[#080808] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] min-w-[32px] min-h-[32px]"
                  aria-label="Clear selected resume"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <Button type="submit" disabled={uploading || !file} size="sm">
                <FileUp className="w-4 h-4" />
                {uploading ? 'Extracting...' : 'Extract & Preview Updates'}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#777777]">
          <span className="font-medium text-[#080808]">Apply mode:</span>
          <button
            type="button"
            onClick={() => onMergeModeChange('merge')}
            className={`px-2.5 py-1 rounded-[10px] border font-medium transition-colors min-h-[28px] ${
              mergeMode === 'merge'
                ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C]'
                : 'bg-white text-[#080808] border-[#EEEEEE] hover:bg-[#F8F8F8]'
            }`}
          >
            Merge new &amp; fill empty
          </button>
          <button
            type="button"
            onClick={() => onMergeModeChange('fill_empty')}
            className={`px-2.5 py-1 rounded-[10px] border font-medium transition-colors min-h-[28px] ${
              mergeMode === 'fill_empty'
                ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C]'
                : 'bg-white text-[#080808] border-[#EEEEEE] hover:bg-[#F8F8F8]'
            }`}
          >
            Fill empty fields only
          </button>
        </div>
      </form>

      {resumeReview && (
        <div className="mt-5 pt-5 border-t border-[#EEEEEE] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#080808]">
                Resume Extraction Ready for Review
              </span>
              <Badge tone="emerald">
                {resumeReview.reused ? 'Reused' : 'Extracted'}
              </Badge>
              <Badge tone="slate">
                {extractionMethod === 'heuristic' ? 'Built-in Parser' : extractionMethod}
              </Badge>
            </div>

            {resumeReview.extractedText && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowRawText((prev) => !prev)}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{showRawText ? 'Hide Extracted Text' : 'View Extracted Text'}</span>
                {showRawText ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </Button>
            )}
          </div>

          {warnings.length > 0 && <Alert type="warning">{warnings.join(' ')}</Alert>}

          <div className="rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] p-4 space-y-3">
            {resumeReview.changes.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {resumeReview.changes.map((change) => (
                  <li key={change}>
                    <Badge tone="emerald">{change}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#777777]">
                No new fields added — existing entries were preserved.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#EEEEEE]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={onDiscardResumeUpdates}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Discard Resume Updates
              </Button>
              {hasUnsavedChanges && (
                <Button type="button" size="sm" disabled={saving} onClick={onConfirmSave}>
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Confirm & Save Changes'}
                </Button>
              )}
            </div>
          </div>

          {showRawText && resumeReview.extractedText && (
            <div className="rounded-[12px] border border-[#EEEEEE] bg-[#F8F8F8] p-4">
              <pre className="text-xs text-[#080808] whitespace-pre-wrap max-h-64 overflow-y-auto font-mono leading-relaxed">
                {resumeReview.extractedText}
              </pre>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
