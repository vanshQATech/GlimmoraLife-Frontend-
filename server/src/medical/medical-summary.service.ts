import { Injectable, Logger } from '@nestjs/common';
import { AnthropicService } from '../integrations/anthropic.service';

export interface SummaryFinding {
  label: string;
  value: string;
  severity: 'low' | 'medium' | 'high';
}
export interface SummaryContradiction {
  declared: string;
  observed: string;
}
export interface SummaryResult {
  summary: string;
  findings: SummaryFinding[];
  contradictions: SummaryContradiction[];
  source: string;
  promptVersion: string | null;
}

interface SummaryInput {
  customer: { name?: string; age?: number; occupation?: string };
  medical: { height?: string; weight?: string; smoker?: boolean; preExisting?: string };
  documents: Array<{ name: string; docType?: string }>;
  notes: Array<{ text: string; by?: string }>;
}

const PROMPT_VERSION = 'med-sum-v1';
const SYSTEM_PROMPT = `You are a medical underwriting assistant for a life and health insurance platform. Given the applicant's declared data, uploaded document names, and reviewer notes, write a concise medical summary (under 200 words) suitable for an underwriter. Flag contradictions between declared facts and what documents/notes suggest. Output ONLY valid JSON with this exact shape, no markdown fences, no commentary:
{
  "summary": string,
  "findings": [{ "label": string, "value": string, "severity": "low"|"medium"|"high" }],
  "contradictions": [{ "declared": string, "observed": string }]
}`;

@Injectable()
export class MedicalSummaryService {
  private readonly logger = new Logger('MedicalSummary');

  constructor(private readonly anthropic: AnthropicService) {}

  async generate(input: SummaryInput): Promise<SummaryResult> {
    if (this.anthropic.hasApiKey()) {
      try {
        return await this.generateWithAi(input);
      } catch (e) {
        this.logger.warn(`AI summary failed, using heuristic. Reason: ${(e as Error).message}`);
      }
    }
    return this.generateHeuristic(input);
  }

  // -------- AI path --------

  private async generateWithAi(input: SummaryInput): Promise<SummaryResult> {
    const userPayload = JSON.stringify({
      customer: input.customer,
      medical: input.medical,
      documents: input.documents.map(d => ({ name: d.name, type: d.docType ?? null })),
      notes: input.notes.map(n => n.text),
    });

    const text = await this.anthropic.ask(userPayload, {
      system: SYSTEM_PROMPT,
      maxTokens: 800,
      temperature: 0.2,
    });

    const json = this.extractJson(text);
    const parsed = JSON.parse(json);
    return {
      summary: String(parsed.summary ?? '').trim(),
      findings: Array.isArray(parsed.findings) ? parsed.findings.map(this.coerceFinding) : [],
      contradictions: Array.isArray(parsed.contradictions) ? parsed.contradictions : [],
      source: 'anthropic-claude-haiku-4-5',
      promptVersion: PROMPT_VERSION,
    };
  }

  private coerceFinding(raw: any): SummaryFinding {
    const sev = String(raw?.severity ?? 'low').toLowerCase();
    return {
      label: String(raw?.label ?? '').trim(),
      value: String(raw?.value ?? '').trim(),
      severity: sev === 'high' ? 'high' : sev === 'medium' ? 'medium' : 'low',
    };
  }

  /** Strip markdown fences if Claude added them. */
  private extractJson(text: string): string {
    const fenced = text.match(/```(?:json)?\s*([\s\S]+?)\s*```/);
    if (fenced) return fenced[1];
    return text.trim();
  }

  // -------- Heuristic fallback --------

  private generateHeuristic(input: SummaryInput): SummaryResult {
    const findings: SummaryFinding[] = [];
    const contradictions: SummaryContradiction[] = [];
    const c = input.customer ?? {};
    const m = input.medical ?? {};

    findings.push({
      label: 'Smoker',
      value: m.smoker ? 'Yes' : 'No',
      severity: m.smoker ? 'high' : 'low',
    });

    const pre = (m.preExisting ?? '').toString().toLowerCase().trim();
    if (pre && pre !== 'none' && pre !== 'nil' && pre !== 'no') {
      const sev: SummaryFinding['severity'] =
        /cardiac|copd|cancer|stroke|kidney|liver/.test(pre) ? 'high' :
        /diabet|hypertens|asthma|thyroid/.test(pre) ? 'medium' : 'low';
      findings.push({ label: 'Pre-existing', value: m.preExisting ?? '', severity: sev });
    } else {
      findings.push({ label: 'Pre-existing', value: 'None declared', severity: 'low' });
    }

    const heightCm = parseFloat(String(m.height ?? '').replace(/[^0-9.]/g, ''));
    const weightKg = parseFloat(String(m.weight ?? '').replace(/[^0-9.]/g, ''));
    let bmi: number | null = null;
    if (heightCm > 0 && weightKg > 0) {
      bmi = weightKg / Math.pow(heightCm / 100, 2);
      const sev: SummaryFinding['severity'] = bmi >= 30 ? 'high' : (bmi >= 27 || bmi < 18) ? 'medium' : 'low';
      findings.push({ label: 'BMI', value: bmi.toFixed(1), severity: sev });
    }

    if (typeof c.age === 'number' && c.age >= 55) {
      findings.push({ label: 'Age band', value: `${c.age} (senior)`, severity: 'medium' });
    }

    // Contradiction heuristics
    const corpus = [
      ...input.documents.map(d => d.name.toLowerCase()),
      ...input.notes.map(n => n.text.toLowerCase()),
    ].join(' \n ');

    if (m.smoker === false && /\bsmok|tobacco|nicotine\b/.test(corpus)) {
      contradictions.push({
        declared: 'Non-smoker',
        observed: 'Smoking-related evidence appears in documents/notes',
      });
    }
    if ((!pre || pre === 'none') && /diabet|hypertens|cardiac|copd|asthma/.test(corpus)) {
      contradictions.push({
        declared: 'No pre-existing conditions',
        observed: 'Chronic condition referenced in documents/notes',
      });
    }

    const summary =
      `Applicant ${c.name ?? 'unknown'}` +
      (c.age ? `, age ${c.age}` : '') +
      (c.occupation ? `, ${c.occupation}` : '') +
      `. Smoker: ${m.smoker ? 'Yes' : 'No'}. ` +
      `Declared: ${pre ? m.preExisting : 'no pre-existing conditions'}. ` +
      (bmi !== null ? `BMI ${bmi.toFixed(1)}. ` : '') +
      `${input.documents.length} document(s), ${input.notes.length} medical note(s) on file.` +
      (contradictions.length ? ` ${contradictions.length} contradiction flag(s) raised.` : '');

    return {
      summary,
      findings,
      contradictions,
      source: 'heuristic-v1',
      promptVersion: PROMPT_VERSION,
    };
  }
}
