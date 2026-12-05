import { days, reviewAngles, rubric } from '../public/week1.js';
import { hasWorkspace, reply } from './_workspace.mjs';

const groq = 'https://api.groq.com/openai/v1';
const chatModel = () => process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const speechModel = () => process.env.GROQ_SPEECH_MODEL || 'whisper-large-v3-turbo';
const maxAudio = 4_000_000;
const audioTypes = /^audio\/(webm|ogg|mp4|mpeg|wav|x-m4a|m4a|aac)/;
const clip = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const score = value => Number.isFinite(Number(value)) ? Math.max(0, Math.min(20, Math.round(Number(value)))) : 0;

async function groqFetch(path, init) {
  const response = await fetch(`${groq}${path}`, {
    ...init,
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, ...init.headers },
  });
  if (!response.ok) throw new Error(`groq_${response.status}`);
  return response.json();
}

async function transcribe(audio) {
  const form = new FormData();
  form.append('file', audio, audio.name || 'answer.webm');
  form.append('model', speechModel());
  form.append('language', 'ja');
  form.append('response_format', 'json');
  const result = await groqFetch('/audio/transcriptions', { method: 'POST', body: form });
  return clip(result.text, 3000);
}

function prompt(day, index, answer, spoken) {
  const [question, model] = day.review[index];
  const criteria = rubric.filter(([key]) => spoken || key !== 'fluency');
  return [
    {
      role: 'system',
      content: `Bạn là người phỏng vấn kỹ thuật người Nhật, chấm câu trả lời tiếng Nhật của một ứng viên Java backend fresher người Việt.
Chấm công bằng theo trình độ fresher: đúng ý chính là đủ, không đòi chi tiết nâng cao. Câu trả lời mẫu chỉ để tham khảo; ý đúng diễn đạt khác vẫn được điểm.
Mỗi tiêu chí chấm 0–20: ${criteria.map(([key, label]) => `${key} (${label})`).join(', ')}.
${spoken ? 'Câu trả lời là bản chép lời tự động từ ghi âm. Bỏ qua lỗi chính tả do chép lời; chấm fluency dựa trên độ liền mạch, câu dở dang và từ đệm.' : 'Câu trả lời được viết tay.'}
Nếu câu trả lời trống, lạc đề hoặc không phải tiếng Nhật thì cho điểm thấp và nói rõ lý do.
feedback và missing viết bằng tiếng Việt, nói trực tiếp với người học và xưng "bạn". corrected là câu trả lời của ứng viên đã sửa thành tiếng Nhật tự nhiên, 2–3 câu, giữ ý của ứng viên.`,
    },
    {
      role: 'user',
      content: `Chủ đề buổi học: ${day.title} (${day.jp})
Góc hỏi: ${reviewAngles[index].join(' — ')}
Câu hỏi: ${question}
Câu trả lời mẫu: ${model}
Câu trả lời của ứng viên: ${answer || '(trống)'}`,
    },
  ];
}

function schema(criteria) {
  return {
    name: 'grade',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['scores', 'feedback', 'missing', 'corrected'],
      properties: {
        scores: {
          type: 'object',
          additionalProperties: false,
          required: criteria.map(([key]) => key),
          properties: Object.fromEntries(criteria.map(([key, label]) => [key, { type: 'integer', description: `${label}, 0–20` }])),
        },
        feedback: { type: 'string', description: '2–3 câu nhận xét bằng tiếng Việt' },
        missing: { type: 'array', items: { type: 'string' }, description: 'Ý kỹ thuật còn thiếu, bằng tiếng Việt; mảng rỗng nếu đủ ý' },
        corrected: { type: 'string', description: 'Câu trả lời đã sửa, tiếng Nhật' },
      },
    },
  };
}

async function grade(day, index, answer, spoken) {
  const criteria = rubric.filter(([key]) => spoken || key !== 'fluency');
  const result = await groqFetch('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: chatModel(),
      messages: prompt(day, index, answer, spoken),
      response_format: { type: 'json_schema', json_schema: schema(criteria) },
      reasoning_effort: 'low',
      temperature: 0.2,
      max_completion_tokens: 1200,
    }),
  });
  const parsed = JSON.parse(result.choices?.[0]?.message?.content ?? '{}');
  const scores = Object.fromEntries(criteria.map(([key]) => [key, score(parsed.scores?.[key])]));
  return {
    scores,
    total: Object.values(scores).reduce((sum, value) => sum + value, 0),
    max: criteria.length * 20,
    feedback: clip(parsed.feedback, 800),
    missing: (Array.isArray(parsed.missing) ? parsed.missing : []).map(item => clip(item, 200)).filter(Boolean).slice(0, 4),
    corrected: clip(parsed.corrected, 600),
  };
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
    if (!process.env.GROQ_API_KEY) return reply({ error: 'not_configured' }, 503);
    if (Number(request.headers.get('content-length') ?? 0) > maxAudio + 50_000) return reply({ error: 'too_large' }, 413);
    try {
      if (!await hasWorkspace(request)) return reply({ error: 'missing_access' }, 401);
    } catch {
      return reply({ error: 'unavailable' }, 503);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return reply({ error: 'invalid_request' }, 400);
    }
    const day = days[Number(form.get('day'))];
    const index = Number(form.get('question'));
    if (!day || !Number.isInteger(index) || !day.review[index]) return reply({ error: 'invalid_request' }, 400);

    const audio = form.get('audio');
    const spoken = audio instanceof Blob;
    if (spoken && (audio.size === 0 || audio.size > maxAudio || !audioTypes.test(audio.type))) {
      return reply({ error: 'invalid_audio' }, 400);
    }
    try {
      const heard = spoken ? await transcribe(audio) : '';
      const answer = spoken ? heard : clip(form.get('answer'), 1000);
      if (!answer) return reply({ error: 'empty_answer' }, 400);
      return reply({ ...await grade(day, index, answer, spoken), ...(spoken ? { heard } : {}) });
    } catch (error) {
      console.error('Grading failed', error?.message);
      return reply({ error: 'grading_failed' }, 502);
    }
  },
};
