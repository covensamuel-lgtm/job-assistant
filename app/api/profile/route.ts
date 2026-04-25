import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';

export async function GET() {
  const db = getDb();
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  return NextResponse.json(profile || {});
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { cv_text, interests, name, email } = body;

  const db = getDb();
  db.prepare(`
    INSERT INTO profile (id, cv_text, interests, name, email, updated_at)
    VALUES (1, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      cv_text = excluded.cv_text,
      interests = excluded.interests,
      name = excluded.name,
      email = excluded.email,
      updated_at = excluded.updated_at
  `).run(cv_text, interests, name, email);

  return NextResponse.json({ success: true });
}
