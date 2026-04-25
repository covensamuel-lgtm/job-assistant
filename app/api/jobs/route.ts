import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { scrapeLinkedInJob } from '@/lib/scraper';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  const db = getDb();
  const jobs = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all();
  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { url, title, company, location, description } = body;

  if (!url || !url.includes('linkedin.com')) {
    return NextResponse.json({ error: 'Please enter a LinkedIn job URL' }, { status: 400 });
  }

  const db = getDb();
  const id = uuidv4();

  // If user manually provided job details, skip scraping
  if (title && description) {
    db.prepare(`
      INSERT INTO jobs (id, url, title, company, location, description, status)
      VALUES (?, ?, ?, ?, ?, ?, 'scraped')
    `).run(id, url, title, company || '', location || '', description);
    return NextResponse.json({ id });
  }

  db.prepare(`INSERT INTO jobs (id, url, status) VALUES (?, ?, 'scraping')`).run(id, url);

  scrapeLinkedInJob(url)
    .then((details) => {
      db.prepare(`
        UPDATE jobs SET title = ?, company = ?, location = ?, description = ?, status = 'scraped', updated_at = datetime('now')
        WHERE id = ?
      `).run(details.title, details.company, details.location, details.description, id);
    })
    .catch(() => {
      db.prepare(`UPDATE jobs SET status = 'error' WHERE id = ?`).run(id);
    });

  return NextResponse.json({ id });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const db = getDb();
  db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
