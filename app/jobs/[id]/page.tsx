'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

interface Job {
  id: string;
  url: string;
  title: string;
  company: string;
  location: string;
  description: string;
  cover_letter: string | null;
  company_research: string | null;
  interview_prep: string | null;
  status: string;
}

type Tab = 'cover-letter' | 'research' | 'interview';

function ContentBlock({ content }: { content: string }) {
  return (
    <div className="prose prose-sm max-w-none text-gray-800 leading-relaxed whitespace-pre-wrap">
      {content}
    </div>
  );
}

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [job, setJob] = useState<Job | null>(null);
  const [tab, setTab] = useState<Tab>('cover-letter');
  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [coverLetterDraft, setCoverLetterDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadJob() {
    const res = await fetch(`/api/jobs/${id}`);
    const data = await res.json();
    setJob(data);
    if (data.cover_letter && !coverLetterDraft) {
      setCoverLetterDraft(data.cover_letter);
    }
  }

  useEffect(() => { loadJob(); }, [id]);

  useEffect(() => {
    if (job?.status === 'generating') {
      const interval = setInterval(loadJob, 2000);
      return () => clearInterval(interval);
    }
  }, [job?.status]);

  useEffect(() => {
    if (job?.cover_letter && !coverLetterDraft) {
      setCoverLetterDraft(job.cover_letter);
    }
  }, [job?.cover_letter]);

  async function generate() {
    setGenerating(true);
    setError('');
    const res = await fetch(`/api/jobs/${id}/generate`, { method: 'POST' });
    const data = await res.json();
    setGenerating(false);
    if (data.error) {
      setError(data.error);
    } else {
      setCoverLetterDraft(data.coverLetter);
      loadJob();
    }
  }

  async function saveCoverLetter() {
    setSaving(true);
    await fetch(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cover_letter: coverLetterDraft }),
    });
    setSaving(false);
    setEditing(false);
    loadJob();
  }

  if (!job) return <div className="text-gray-400 py-16 text-center text-sm">Loading...</div>;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'cover-letter', label: 'Cover Letter' },
    { key: 'research', label: 'Company Research' },
    { key: 'interview', label: 'Interview Prep' },
  ];

  return (
    <div className="space-y-5">
      <Link href="/" className="text-sm text-blue-600 hover:text-blue-800 font-medium">← Back to Jobs</Link>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{job.title}</h1>
            <p className="text-gray-500 mt-0.5 text-sm">{job.company}{job.location ? ` · ${job.location}` : ''}</p>
          </div>
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:text-blue-800 font-medium shrink-0">
            View on LinkedIn →
          </a>
        </div>

        {job.description && (
          <details className="mt-4">
            <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700 select-none">Show job description</summary>
            <div className="mt-2 text-sm text-gray-600 whitespace-pre-wrap max-h-52 overflow-y-auto bg-gray-50 rounded-lg p-3 border border-gray-100">
              {job.description}
            </div>
          </details>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{error}</div>
      )}

      {job.status !== 'ready' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 text-center">
          {job.status === 'scraping' && (
            <p className="text-gray-500 text-sm">Fetching job details...</p>
          )}
          {job.status === 'generating' && (
            <p className="text-purple-600 text-sm font-medium">Generating your cover letter, research, and interview prep... (~30 seconds)</p>
          )}
          {(job.status === 'scraped' || job.status === 'error') && (
            <>
              <p className="text-gray-600 mb-4 text-sm">Ready to generate your personalised cover letter, company research, and interview prep.</p>
              <button
                onClick={generate}
                disabled={generating}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors"
              >
                {generating ? 'Generating...' : 'Generate with AI'}
              </button>
            </>
          )}
        </div>
      )}

      {job.status === 'ready' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="flex border-b border-gray-200">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  tab === t.key
                    ? 'border-blue-500 text-blue-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === 'cover-letter' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-900">Cover Letter</h2>
                  <div className="flex gap-2">
                    {editing ? (
                      <>
                        <button onClick={() => setEditing(false)} className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border border-gray-200">Cancel</button>
                        <button onClick={saveCoverLetter} disabled={saving} className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg disabled:opacity-50">
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                      </>
                    ) : (
                      <button onClick={() => setEditing(true)} className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border border-gray-200">
                        Edit
                      </button>
                    )}
                  </div>
                </div>
                {editing ? (
                  <textarea
                    value={coverLetterDraft}
                    onChange={(e) => setCoverLetterDraft(e.target.value)}
                    rows={20}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <ContentBlock content={job.cover_letter || ''} />
                )}
              </div>
            )}

            {tab === 'research' && (
              <div>
                <h2 className="font-semibold text-gray-900 mb-4">Company Research</h2>
                <ContentBlock content={job.company_research || ''} />
              </div>
            )}

            {tab === 'interview' && (
              <div>
                <h2 className="font-semibold text-gray-900 mb-4">Interview Prep</h2>
                <ContentBlock content={job.interview_prep || ''} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
