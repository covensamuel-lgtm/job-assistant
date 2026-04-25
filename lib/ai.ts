import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface Profile {
  cv_text: string;
  interests: string;
  name: string;
  email: string;
}

interface JobDetails {
  title: string;
  company: string;
  location: string;
  description: string;
}

export async function generateCoverLetter(profile: Profile, job: JobDetails): Promise<string> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: `You are an expert career coach writing tailored cover letters. Write in a professional but genuine tone. Be specific to the job and company. Keep it to 3-4 paragraphs.`,
    messages: [
      {
        role: 'user',
        content: `Write a cover letter for this job application.

APPLICANT CV:
${profile.cv_text}

APPLICANT INTERESTS & NOTES:
${profile.interests}

JOB TITLE: ${job.title}
COMPANY: ${job.company}
LOCATION: ${job.location}
JOB DESCRIPTION:
${job.description}

Write a compelling, personalized cover letter. Address it to the hiring team at ${job.company}.`,
      },
    ],
  });

  return message.content[0].type === 'text' ? message.content[0].text : '';
}

export async function generateCompanyResearch(profile: Profile, job: JobDetails): Promise<string> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: `You are a career researcher helping job candidates understand companies before applying. Be concise and actionable.`,
    messages: [
      {
        role: 'user',
        content: `Based on this job posting, provide company research and insights.

COMPANY: ${job.company}
JOB TITLE: ${job.title}
JOB DESCRIPTION:
${job.description}

APPLICANT BACKGROUND:
${profile.cv_text}

APPLICANT INTERESTS:
${profile.interests}

Provide:
1. **Company Values & Culture** — What this company seems to value based on the job description language and role
2. **What They're Looking For** — Key themes in what they need
3. **Red Flags to Watch** — Anything to clarify or be cautious about
4. **Why You'd Be a Good Fit** — Based on the applicant's background and interests
5. **Questions to Ask Them** — 3 smart questions to ask in an interview

Be specific and practical.`,
      },
    ],
  });

  return message.content[0].type === 'text' ? message.content[0].text : '';
}

export async function generateInterviewPrep(profile: Profile, job: JobDetails): Promise<string> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    system: `You are an expert interview coach. Help candidates prepare specifically for their target role using their background.`,
    messages: [
      {
        role: 'user',
        content: `Prepare interview advice for this specific job application.

APPLICANT CV:
${profile.cv_text}

APPLICANT INTERESTS:
${profile.interests}

JOB TITLE: ${job.title}
COMPANY: ${job.company}
JOB DESCRIPTION:
${job.description}

Provide:
1. **Likely Interview Questions** — 5-7 questions they'll probably ask for this specific role
2. **Suggested Answers** — For each question, a tailored answer based on the applicant's actual background
3. **Key Stories to Prepare** — 3 specific experiences from their CV to have ready as STAR-format stories
4. **Salary Negotiation Tips** — What to know about negotiating for this type of role

Be specific to their background, not generic.`,
      },
    ],
  });

  return message.content[0].type === 'text' ? message.content[0].text : '';
}
