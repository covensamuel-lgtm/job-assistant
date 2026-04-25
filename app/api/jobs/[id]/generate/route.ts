import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { generateCoverLetter, generateCompanyResearch, generateInterviewPrep } from '@/lib/ai';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Record<string, string> | undefined;
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<string, string> | undefined;

  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  if (!profile?.cv_text) return NextResponse.json({ error: 'No profile found. Please set up your profile first.' }, { status: 400 });

  const jobDetails = {
    title: job.title || '',
    company: job.company || '',
    location: job.location || '',
    description: job.description || '',
  };

  const profileData = {
    cv_text: profile.cv_text,
    interests: profile.interests || '',
    name: profile.name || '',
    email: profile.email || '',
  };

  db.prepare(`UPDATE jobs SET status = 'generating', updated_at = datetime('now') WHERE id = ?`).run(id);

  try {
    const [coverLetter, companyResearch, interviewPrep] = await Promise.all([
      generateCoverLetter(profileData, jobDetails),
      generateCompanyResearch(profileData, jobDetails),
      generateInterviewPrep(profileData, jobDetails),
    ]);

    db.prepare(`
      UPDATE jobs SET cover_letter = ?, company_research = ?, interview_prep = ?, status = 'ready', updated_at = datetime('now')
      WHERE id = ?
    `).run(coverLetter, companyResearch, interviewPrep, id);

    return NextResponse.json({ coverLetter, companyResearch, interviewPrep });
  } catch (err) {
    db.prepare(`UPDATE jobs SET status = 'scraped', updated_at = datetime('now') WHERE id = ?`).run(id);
    const message = err instanceof Error ? err.message : 'Generation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
