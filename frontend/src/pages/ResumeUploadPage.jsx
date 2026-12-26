import { useState } from 'react';
import { FileText, Upload } from 'lucide-react';

import { Alert, Badge, Button, Card, PageHeader } from '../components/UI';
import { extractErrorMessage, resumeService } from '../services/api';

export default function ResumeUploadPage() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file first.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const data = await resumeService.upload(file);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload and extract PDF resume.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Resume Upload"
        description="Upload a text-based PDF resume (max 5 MB) for PyMuPDF extraction."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Upload PDF Resume</h2>
          <p className="text-xs text-slate-500 mb-4">
            Duplicate PDFs are detected by SHA-256 hash so they are not re-extracted unnecessarily.
          </p>

          {error && (
            <Alert type="error" className="mb-4">
              {error}
            </Alert>
          )}
          {result && (
            <Alert type="success" className="mb-4">
              Resume processed successfully{' '}
              {result.reused ? '(reused existing extraction).' : '(new extraction saved).'}
              {result.profile_fields_filled?.length > 0 &&
                ` Added to your profile: ${result.profile_fields_filled.join(', ').replaceAll('_', ' ')}.`}
            </Alert>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <label className="block border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-indigo-400 transition-colors">
              <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
              <span className="text-sm font-medium text-slate-700 block">
                {file ? file.name : 'Choose a PDF file'}
              </span>
              <span className="text-xs text-slate-400 block mt-1">PDF only, up to 5 MB</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setError('');
                }}
              />
            </label>

            <Button type="submit" disabled={uploading || !file} className="w-full">
              {uploading ? 'Extracting PDF text...' : 'Upload & Extract Resume'}
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Extracted Text</h2>
            </div>
            {result && (
              <Badge tone={result.reused ? 'sky' : 'emerald'}>
                {result.reused ? 'Reused' : 'Freshly Extracted'}
              </Badge>
            )}
          </div>

          {result?.extracted_text ? (
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 whitespace-pre-wrap max-h-96 overflow-y-auto font-mono">
              {result.extracted_text}
            </pre>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">
              Upload a resume to inspect the extracted text here.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
