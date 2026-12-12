import { generateDatasetChatReply } from '../server/geminiService.js';
import type { AdvisorReport, ChatMessage, DatasetProfile } from '../shared/types.js';
import { extractApiKeyHeader, type ServerlessReq, type ServerlessRes } from './_utils.js';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
      profile?: DatasetProfile;
      report?: AdvisorReport;
      messages?: ChatMessage[];
      question?: string;
      model?: string;
    };

    if (!body?.profile || !body?.report || !body?.question?.trim()) {
      res.status(400).json({ error: 'Profile, report, and question are required.' });
      return;
    }

    const apiKey = extractApiKeyHeader(req);
    const reply = await generateDatasetChatReply({
      profile: body.profile,
      report: body.report,
      messages: body.messages ?? [],
      question: body.question.trim(),
      model: body.model,
      apiKey,
    });

    res.status(200).json(reply);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Chat generation failed.';
    res.status(500).json({ error: message });
  }
}
