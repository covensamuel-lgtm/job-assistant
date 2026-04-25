export interface JobDetails {
  title: string;
  company: string;
  location: string;
  description: string;
}

export async function scrapeLinkedInJob(url: string): Promise<JobDetails> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  const html = await res.text();

  // Try JSON-LD structured data first — most reliable
  const jsonLdMatch = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  if (jsonLdMatch) {
    try {
      const data = JSON.parse(jsonLdMatch[1]);
      const title = data.title || data.name || '';
      const company = data.hiringOrganization?.name || '';
      const location = data.jobLocation?.address?.addressLocality
        || data.jobLocation?.address?.addressRegion
        || '';
      const description = stripHtml(data.description || '').slice(0, 4000);
      if (title) {
        return { title, company, location, description };
      }
    } catch {
      // fall through to regex
    }
  }

  // Fallback: regex on raw HTML
  const title = extractFirst(html, [
    /class="[^"]*top-card-layout__title[^"]*"[^>]*>([^<]+)</i,
    /<title>([^|<]+)/i,
  ]);

  const company = extractFirst(html, [
    /class="[^"]*topcard__org-name-link[^"]*"[^>]*>\s*([^<]+)\s*</i,
    /"hiringOrganization"[^{]*\{[^}]*"name"\s*:\s*"([^"]+)"/i,
    /class="[^"]*company-name[^"]*"[^>]*>([^<]+)</i,
  ]);

  const location = extractFirst(html, [
    /class="[^"]*topcard__flavor--bullet[^"]*"[^>]*>([^<]+)</i,
    /"addressLocality"\s*:\s*"([^"]+)"/i,
  ]);

  const description = extractFirst(html, [
    /class="[^"]*description__text[^"]*"[^>]*>([\s\S]{100,4000}?)<\/div>\s*<\/div>/i,
    /id="job-details"[^>]*>([\s\S]{100,4000}?)<\/div>/i,
  ]);

  return {
    title: title?.trim() || 'Unknown Title',
    company: company?.trim() || 'Unknown Company',
    location: location?.trim() || '',
    description: description ? stripHtml(description).slice(0, 4000) : '',
  };
}

function extractFirst(html: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const m = html.match(pattern);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return '';
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
