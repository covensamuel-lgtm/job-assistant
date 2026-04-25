'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface Job {
  id: string;
  url: string;
  title: string | null;
  company: string | null;
  location: string | null;
  status: string;
  created_at: string;
}

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  scraping:   { text: 'Fetching job...',          color: 'bg-yellow-100 text-yellow-800' },
  scraped:    { text: 'Ready to generate',         color: 'bg-blue-100 text-blue-800' },
  generating: { text: 'Generating AI content...', color: 'bg-purple-100 text-purple-800' },
  ready:      { text: 'Ready to review',           color: 'bg-green-100 text-green-800' },
  error:      { text: 'Failed to fetch',           color: 'bg-red-100 text-red-800' },
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [url, setUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [manual, setManual] = useState({ title: '', company: '', location: '', description: '' });

  const loadJobs = useCallback(async () => {
    const res = await fetch('/api/jobs');
    setJobs(await res.json());
  }, []);

  useEffect(() => {
    loadJobs();
    const interval = setInterval(loadJobs, 3000);
    return () => clearInterval(interval);
  }, [loadJobs]);

  async function addJob() {
    setError('');
    if (!manual.title || !manual.company || !manual.description) return;
    setAdding(true);
    const jobUrl = url.trim() || 'https://www.linkedin.com/jobs/';
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: jobUrl, ...manual }),
    });
    const data = await res.json();
    setAdding(false);
    if (data.error) {
      setError(data.error);
    } else {
      setUrl('');
      setManual({ title: '', company: '', location: '', description: '' });
      loadJobs();
    }
  }

  async function deleteJob(id: string) {
    await fetch('/api/jobs', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    loadJobs();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
        <Link href="/profile" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
          Edit Profile →
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
        <p className="text-sm text-gray-500">Open the job on LinkedIn, copy the details, and paste them below.</p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Job Title <span className="text-red-500">*</span></label>
            <input
              value={manual.title}
              onChange={(e) => setManual({ ...manual, title: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Marketing Manager"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Company <span className="text-red-500">*</span></label>
            <input
              value={manual.company}
              onChange={(e) => setManual({ ...manual, company: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Acme Corp"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
            <input
              value={manual.location}
              onChange={(e) => setManual({ ...manual, location: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. London, UK"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">LinkedIn URL</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://www.linkedin.com/jobs/view/..."
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Job Description <span className="text-red-500">*</span></label>
          <textarea
            value={manual.description}
            onChange={(e) => setManual({ ...manual, description: e.target.value })}
            rows={7}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Paste the full job description from LinkedIn here..."
          />
        </div>

        {error && <p className="text-red-600 text-xs">{error}</p>}

        <button
          onClick={addJob}
          disabled={adding || !manual.title || !manual.company || !manual.description}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {adding ? 'Adding...' : 'Add Job'}
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base font-medium">No jobs yet</p>
          <p className="text-sm mt-1">Paste a LinkedIn job URL above to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => {
            const s = STATUS_LABEL[job.status] || { text: job.status, color: 'bg-gray-100 text-gray-700' };
            return (
              <div key={job.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{job.title || 'Fetching...'}</p>
                  {job.company && (
                    <p className="text-sm text-gray-500 mt-0.5">
                      {job.company}{job.location ? ` · ${job.location}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${s.color}`}>{s.text}</span>
                  {(job.status === 'ready' || job.status === 'scraped') && (
                    <Link
                      href={`/jobs/${job.id}`}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors ${
                        job.status === 'ready' ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {job.status === 'ready' ? 'Review' : 'Generate'}
                    </Link>
                  )}
                  {job.status === 'error' && (
                    <Link href={`/jobs/${job.id}`} className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-gray-500 hover:bg-gray-600">
                      Enter manually
                    </Link>
                  )}
                  <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1.5">
                    View
                  </a>
                  <button onClick={() => deleteJob(job.id)} className="text-xs text-gray-300 hover:text-red-500 px-2 py-1.5 transition-colors">
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
