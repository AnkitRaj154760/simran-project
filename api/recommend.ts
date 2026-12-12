import { generateAdvisorReport } from '../server/geminiService.js';
import type { DatasetProfile } from '../shared/types.js';
import { extractApiKeyHeader, type ServerlessReq, type ServerlessRes } from './_utils.js';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
      profile?: DatasetProfile;
      businessGoal?: string;
      model?: string;
    };

    if (!body?.profile || !Array.isArray(body.profile.columns) || body.profile.columns.length === 0) {
      res.status(400).json({ error: 'Invalid or empty dataset profile payload.' });
      return;
    }

    const apiKey = extractApiKeyHeader(req);
    const result = await generateAdvisorReport({
      profile: body.profile,
      businessGoal: body.businessGoal,
      model: body.model,
      apiKey,
      mode: 'server',
    });

    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate recommendations.';
    const status = message.toLowerCase().includes('api key') ? 401 : 500;
    res.status(status).json({ error: message });
  }
}
