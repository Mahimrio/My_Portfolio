import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ContextItem {
  id: string;
  label: string;
}

interface ExistingContext {
  existingProjectAccents?: string[];
  achievements?: ContextItem[];
  certificates?: ContextItem[];
  projects?: ContextItem[];
  skills?: ContextItem[];
}

interface AgentRequestBody {
  prompt: string;
  entityHint?: 'auto' | 'achievement' | 'certificate' | 'project' | 'skill';
  fileBase64?: string;
  fileMimeType?: string;
  existingContext?: ExistingContext;
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    action: { type: 'STRING', enum: ['create', 'update', 'delete'] },
    entity: { type: 'STRING', enum: ['achievement', 'certificate', 'project', 'skill'] },
    targetId: { type: 'STRING', nullable: true },
    summary: { type: 'STRING' },
    warnings: { type: 'ARRAY', items: { type: 'STRING' } },
    achievement: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        place: { type: 'STRING' },
        category: { type: 'STRING' },
        event: { type: 'STRING' },
        scope: { type: 'STRING' },
        accent: { type: 'STRING' },
        icon: { type: 'STRING', enum: ['trophy', 'medal', 'star'] },
      },
      required: ['place', 'category', 'event', 'scope', 'accent', 'icon'],
    },
    certificate: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        title: { type: 'STRING' },
        issuer: { type: 'STRING' },
        date: { type: 'STRING' },
        description: { type: 'STRING' },
        credentialId: { type: 'STRING', nullable: true },
        link: { type: 'STRING', nullable: true },
        accent: { type: 'STRING' },
        featured: { type: 'BOOLEAN' },
        previewTags: {
          type: 'OBJECT',
          properties: {
            topLeft: { type: 'STRING' },
            topRight: { type: 'STRING' },
            heading: { type: 'STRING' },
            subtext: { type: 'STRING' },
            footerText: { type: 'STRING' },
          },
          required: ['topLeft', 'topRight', 'heading', 'subtext', 'footerText'],
        },
      },
      required: ['title', 'issuer', 'date', 'description', 'accent', 'featured', 'previewTags'],
    },
    project: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        title: { type: 'STRING' },
        subtitle: { type: 'STRING' },
        description: { type: 'STRING' },
        tags: { type: 'ARRAY', items: { type: 'STRING' } },
        role: { type: 'STRING' },
        github: { type: 'STRING', nullable: true },
        live: { type: 'STRING', nullable: true },
        inDevelopment: { type: 'BOOLEAN' },
        featured: { type: 'BOOLEAN' },
        accent: { type: 'STRING' },
      },
      required: ['title', 'subtitle', 'description', 'tags', 'role', 'inDevelopment', 'featured', 'accent'],
    },
    skill: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        name: { type: 'STRING' },
        category: { type: 'STRING', enum: ['languages', 'frameworks', 'databases', 'tools'] },
        iconUrl: { type: 'STRING', nullable: true },
      },
      required: ['name', 'category'],
    },
  },
  required: ['action', 'entity', 'summary', 'warnings'],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Supabase environment variables are missing in Edge Function.' }, 500);
    }
    if (!geminiApiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured in Supabase.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Missing bearer token in Authorization header.' }, 401);
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse(
        { error: `Unauthorized: ${authError?.message || 'invalid or expired session.'}` },
        401
      );
    }

    const { data: adminRow, error: adminError } = await supabaseClient
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminError || !adminRow) {
      return jsonResponse({ error: 'Forbidden: user is not registered in admin_users.' }, 403);
    }

    const body = (await req.json()) as AgentRequestBody;
    const prompt = (body.prompt || '').trim();
    if (!prompt && !body.fileBase64) {
      return jsonResponse({ error: 'Please provide a text prompt or attach a file.' }, 400);
    }

    const ctx = body.existingContext || {};
    const systemInstruction = [
      'You are the Portfolio CMS Assistant for Mahim Abdullah Rianto (full-stack developer & CSE student at AUST).',
      'Convert the owner instruction (and any attached certificate image/PDF) into a single structured JSON proposal for one portfolio entity.',
      'Supported entities and exact schemas:',
      '1) achievement: { place (e.g. "1st Runners Up", "Champion", "Finalist"), category (e.g. "AI Hackathon"), event (e.g. "3rd IAIT National IT Fest"), scope ("Nationals" | "International" | "University" | "Regional"), accent (hex color like "#f59e0b"), icon ("trophy" | "medal" | "star") }. Use "trophy" for top 3 podiums, "medal" for top 5/10, "star" for finalists/honors.',
      '2) certificate: { title, issuer, date (e.g. "December 2026" or "2026"), description (concise 1-2 sentences), credentialId (string or null), link (URL or null), accent (hex color), featured (boolean), previewTags: { topLeft (short org/badge), topRight ("ACHIEVEMENT" | "PARTICIPATION" | "CERTIFICATE"), heading, subtext, footerText (e.g. "★ OFFICIAL ★" or "★ WINNER ★") } }.',
      '   - If an image or PDF of a certificate is attached, carefully extract title, issuer, date, credentialId, and generate polished description + previewTags directly from the document.',
      '3) project: { title, subtitle, description (detailed 1-2 paragraph overview), tags (array of tech stack strings), role (e.g. "Full-Stack Developer"), github (URL or null), live (URL or null), inDevelopment (boolean), featured (boolean), accent (hex color) }.',
      '   - CRITICAL RULE FOR PROJECTS: Every project MUST have a UNIQUE, visually distinct hex accent color not already in existingProjectAccents and not a near-duplicate of any existing project accent.',
      '4) skill: { name, category ("languages" | "frameworks" | "databases" | "tools"), iconUrl (optional devicon URL or null) }.',
      '',
      'Rules for action & targetId:',
      '- For "create": set targetId to null and populate the matching entity object.',
      '- For "update": match the closest existing item from existingContext, set targetId to its exact id, and populate the full updated entity object (or changed fields + existing fields).',
      '- For "delete": match the closest existing item from existingContext, set targetId to its exact id, and explain clearly in summary.',
      '- Populate ONLY the sub-object matching `entity` (`achievement`, `certificate`, `project`, or `skill`), leaving the others null.',
      '- Add a short warning in `warnings` if any important field (like live URL, github URL, or date) was inferred or left blank.',
      `Entity hint from UI: ${body.entityHint || 'auto'}.`,
      `Existing project accent hexes (DO NOT REUSE): ${JSON.stringify(ctx.existingProjectAccents || [])}`,
      `Existing achievements: ${JSON.stringify(ctx.achievements || [])}`,
      `Existing certificates: ${JSON.stringify(ctx.certificates || [])}`,
      `Existing projects: ${JSON.stringify(ctx.projects || [])}`,
      `Existing skills: ${JSON.stringify(ctx.skills || [])}`,
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [
      { text: prompt || 'Extract all details from this attached document and prepare a portfolio entry.' },
    ];

    if (body.fileBase64 && body.fileMimeType) {
      parts.push({
        inlineData: {
          mimeType: body.fileMimeType,
          data: body.fileBase64,
        },
      });
    }

    const geminiModel = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-3.5-flash-lite';
    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
    const geminiRes = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return jsonResponse({ error: `Gemini API error (${geminiRes.status}): ${errText}` }, 502);
    }

    const geminiJson = await geminiRes.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== 'string') {
      return jsonResponse({ error: 'Gemini returned an empty response.' }, 502);
    }

    const parsed = JSON.parse(rawText);
    const entity = parsed.entity as 'achievement' | 'certificate' | 'project' | 'skill';
    const payload = parsed[entity] ?? {};

    return jsonResponse({
      proposal: {
        action: parsed.action,
        entity,
        targetId: parsed.targetId ?? null,
        summary: parsed.summary || 'Draft generated by Gemini.',
        warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
        payload,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return jsonResponse({ error: message }, 500);
  }
});
