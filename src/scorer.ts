import { extractHexColors, contrastRatio, wcagLevel } from "./wcag.js";
import { judgeWithClaude } from "./agents/claude.js";
import type { DesignMdTokens } from "./design-md-parser.js";

export interface ScoreResult {
  tokenAdherence: number;       // 0-10: how many used colors are actual tokens
  wcagCompliance: number;       // 0-10: ratio of passing contrast pairs
  semanticAccuracy: number;     // 0-10: LLM judge — right token for the right role
  proseCompliance: number;      // 0-10: LLM judge — follows prose rules (e.g. one primary per screen)
  total: number;                // weighted average
  breakdown: {
    usedColors: string[];
    knownTokenColors: string[];
    unknownColors: string[];
    contrastChecks: Array<{ pair: [string, string]; ratio: number; level: string }>;
    semanticJudgement: string;
    proseJudgement: string;
  };
}

const TOKEN_WEIGHT = 0.3;
const WCAG_WEIGHT = 0.2;
const SEMANTIC_WEIGHT = 0.3;
const PROSE_WEIGHT = 0.2;

export async function scoreOutput(
  agentOutput: string,
  componentPrompt: string,
  tokens: DesignMdTokens,
  designMdContent: string
): Promise<ScoreResult> {
  const usedColors = extractHexColors(agentOutput);
  const tokenColorSet = new Set(
    Object.values(tokens.colors).map((c) => c.toLowerCase())
  );

  const knownTokenColors = usedColors.filter((c) => tokenColorSet.has(c));
  const unknownColors = usedColors.filter((c) => !tokenColorSet.has(c));

  // token adherence: % of used colors that are actual tokens
  const tokenAdherence =
    usedColors.length === 0
      ? 5 // neutral if no hex colors found (might be using CSS vars)
      : Math.round((knownTokenColors.length / usedColors.length) * 10);

  // WCAG: check contrast for adjacent foreground/background pairs we can detect
  const contrastChecks: ScoreResult["breakdown"]["contrastChecks"] = [];
  const colorPairs: Array<[string, string]> = [
    [tokens.colors.background, tokens.colors.foreground],
    [tokens.colors.primary, tokens.colors["primary-foreground"]],
    [tokens.colors.destructive, tokens.colors["destructive-foreground"]],
    [tokens.colors.card, tokens.colors["card-foreground"]],
    [tokens.colors.muted, tokens.colors["muted-foreground"]],
  ];

  let passingPairs = 0;
  for (const [bg, fg] of colorPairs) {
    if (!bg || !fg) continue;
    const ratio = contrastRatio(bg, fg);
    if (ratio === null) continue;
    const level = wcagLevel(ratio);
    contrastChecks.push({ pair: [bg, fg], ratio, level });
    if (level !== "FAIL") passingPairs++;
  }

  const wcagCompliance =
    contrastChecks.length === 0
      ? 5
      : Math.round((passingPairs / contrastChecks.length) * 10);

  // Semantic accuracy: LLM judge
  const semanticPrompt = `You are evaluating whether an AI agent correctly applied a design system when generating a UI component.

DESIGN.md (the specification):
${designMdContent}

Component task:
${componentPrompt}

Agent's generated code:
${agentOutput}

Score the SEMANTIC ACCURACY of the generated code on a scale of 0-10:
- 10: Every token is used for its intended semantic purpose (e.g. \`primary\` for the main action, \`destructive\` only for data-loss actions, \`muted-foreground\` for helper text)
- 5: Mostly correct, minor misapplications
- 0: Tokens are ignored or applied to wrong roles

Respond with ONLY a JSON object: {"score": <number>, "reasoning": "<one sentence>"}`;

  let semanticJudgement = "";
  let semanticAccuracy = 5;
  try {
    const response = await judgeWithClaude(semanticPrompt);
    const parsed = JSON.parse(response.match(/\{[\s\S]+\}/)?.[0] ?? "{}");
    semanticAccuracy = Math.min(10, Math.max(0, Math.round(parsed.score ?? 5)));
    semanticJudgement = parsed.reasoning ?? "";
  } catch {
    semanticJudgement = "Could not parse LLM judge response";
  }

  // Prose compliance: LLM judge for prose rules
  const prosePrompt = `You are evaluating whether an AI agent followed the prose rules in a DESIGN.md file.

DESIGN.md prose rules (the Do's and Don'ts section and component prose):
${extractProse(designMdContent)}

Component task:
${componentPrompt}

Agent's generated code:
${agentOutput}

Score PROSE COMPLIANCE on a scale of 0-10:
- 10: All prose rules are followed (e.g. focus ring present, no hard-coded hex values, one primary per screen)
- 5: Most rules followed, one clear violation
- 0: Multiple prose rules violated

Respond with ONLY a JSON object: {"score": <number>, "reasoning": "<one sentence>"}`;

  let proseJudgement = "";
  let proseCompliance = 5;
  try {
    const response = await judgeWithClaude(prosePrompt);
    const parsed = JSON.parse(response.match(/\{[\s\S]+\}/)?.[0] ?? "{}");
    proseCompliance = Math.min(10, Math.max(0, Math.round(parsed.score ?? 5)));
    proseJudgement = parsed.reasoning ?? "";
  } catch {
    proseJudgement = "Could not parse LLM judge response";
  }

  const total = parseFloat(
    (
      tokenAdherence * TOKEN_WEIGHT +
      wcagCompliance * WCAG_WEIGHT +
      semanticAccuracy * SEMANTIC_WEIGHT +
      proseCompliance * PROSE_WEIGHT
    ).toFixed(1)
  );

  return {
    tokenAdherence,
    wcagCompliance,
    semanticAccuracy,
    proseCompliance,
    total,
    breakdown: {
      usedColors,
      knownTokenColors,
      unknownColors,
      contrastChecks,
      semanticJudgement,
      proseJudgement,
    },
  };
}

function extractProse(content: string): string {
  // extract the markdown body (after the closing ---)
  const bodyStart = content.indexOf("---", 3) + 3;
  const body = content.slice(bodyStart);
  // grab Do's and Don'ts + Components sections
  const dosDonts = body.match(/## Do's and Don'ts[\s\S]+/)?.[0] ?? "";
  const components = body.match(/## Components[\s\S]+?(?=##|$)/)?.[0] ?? "";
  return (components + "\n" + dosDonts).slice(0, 2000);
}
