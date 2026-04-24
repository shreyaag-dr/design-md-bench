import { writeFileSync } from "fs";
import type { ScoreResult } from "./scorer.js";

export interface BenchResult {
  agent: string;
  component: string;
  score: ScoreResult;
  output: string;
  durationMs: number;
}

function bar(score: number): string {
  const filled = Math.round(score);
  return "█".repeat(filled) + "░".repeat(10 - filled) + ` ${score}/10`;
}

function wcagTable(checks: ScoreResult["breakdown"]["contrastChecks"]): string {
  if (checks.length === 0) return "_No color pairs extracted._\n";
  const rows = checks.map(
    (c) =>
      `| \`${c.pair[0]}\` / \`${c.pair[1]}\` | ${c.ratio}:1 | ${c.level} |`
  );
  return [
    "| Pair | Ratio | WCAG |",
    "|------|-------|------|",
    ...rows,
  ].join("\n") + "\n";
}

export function generateReport(results: BenchResult[], outPath: string): void {
  const agents = [...new Set(results.map((r) => r.agent))];
  const components = [...new Set(results.map((r) => r.component))];
  const date = new Date().toISOString().split("T")[0];

  const lines: string[] = [];

  lines.push("# DESIGN.md Agent Benchmark Report");
  lines.push("");
  lines.push(`**Date:** ${date}  `);
  lines.push(`**Design system:** shadcn/ui  `);
  lines.push(`**Agents:** ${agents.join(", ")}  `);
  lines.push(`**Components:** ${components.join(", ")}`);
  lines.push("");

  // Summary table
  lines.push("## Summary");
  lines.push("");
  const header = ["| Agent | Component | Token | WCAG | Semantic | Prose | **Total** |"];
  const divider = ["|-------|-----------|-------|------|----------|-------|-----------|"];
  const rows = results.map((r) =>
    `| ${r.agent} | ${r.component} | ${r.score.tokenAdherence}/10 | ${r.score.wcagCompliance}/10 | ${r.score.semanticAccuracy}/10 | ${r.score.proseCompliance}/10 | **${r.score.total}/10** |`
  );
  lines.push(...header, ...divider, ...rows);
  lines.push("");

  // Per-agent averages
  lines.push("## Agent averages");
  lines.push("");
  for (const agent of agents) {
    const agentResults = results.filter((r) => r.agent === agent);
    const avg = (key: keyof ScoreResult) =>
      parseFloat(
        (
          agentResults.reduce((s, r) => s + (r.score[key] as number), 0) /
          agentResults.length
        ).toFixed(1)
      );
    lines.push(`### ${agent}`);
    lines.push("");
    lines.push(`Token adherence:   ${bar(avg("tokenAdherence"))}`);
    lines.push(`WCAG compliance:   ${bar(avg("wcagCompliance"))}`);
    lines.push(`Semantic accuracy: ${bar(avg("semanticAccuracy"))}`);
    lines.push(`Prose compliance:  ${bar(avg("proseCompliance"))}`);
    lines.push(`**Overall:**       ${bar(avg("total"))}`);
    lines.push("");
  }

  // Per-component detail
  lines.push("## Component-level detail");
  lines.push("");

  for (const component of components) {
    lines.push(`### ${component}`);
    lines.push("");

    for (const agent of agents) {
      const result = results.find(
        (r) => r.agent === agent && r.component === component
      );
      if (!result) continue;

      lines.push(`#### ${agent}`);
      lines.push("");
      lines.push(`- Token adherence: **${result.score.tokenAdherence}/10**`);
      lines.push(`  - Colors used: ${result.score.breakdown.usedColors.join(", ") || "none detected"}`);
      lines.push(`  - Unknown (off-system): ${result.score.breakdown.unknownColors.join(", ") || "none"}`);
      lines.push(`- WCAG compliance: **${result.score.wcagCompliance}/10**`);
      lines.push("");
      lines.push(wcagTable(result.score.breakdown.contrastChecks));
      lines.push(`- Semantic accuracy: **${result.score.semanticAccuracy}/10**`);
      lines.push(`  > ${result.score.breakdown.semanticJudgement}`);
      lines.push(`- Prose compliance: **${result.score.proseCompliance}/10**`);
      lines.push(`  > ${result.score.breakdown.proseJudgement}`);
      lines.push("");
      lines.push("<details><summary>Generated code</summary>");
      lines.push("");
      lines.push("```tsx");
      lines.push(result.output.trim());
      lines.push("```");
      lines.push("");
      lines.push("</details>");
      lines.push("");
    }
  }

  // Findings
  lines.push("## Findings");
  lines.push("");
  lines.push("_Auto-generated observations. Review manually before publishing._");
  lines.push("");
  lines.push(generateFindings(results, agents));

  const content = lines.join("\n");
  writeFileSync(outPath, content, "utf-8");
  console.log(`Report written to: ${outPath}`);
}

function generateFindings(results: BenchResult[], agents: string[]): string {
  const findings: string[] = [];

  for (const agent of agents) {
    const agentResults = results.filter((r) => r.agent === agent);
    const avgToken =
      agentResults.reduce((s, r) => s + r.score.tokenAdherence, 0) /
      agentResults.length;
    const avgSemantic =
      agentResults.reduce((s, r) => s + r.score.semanticAccuracy, 0) /
      agentResults.length;
    const avgProse =
      agentResults.reduce((s, r) => s + r.score.proseCompliance, 0) /
      agentResults.length;

    if (avgToken < 5) {
      findings.push(
        `**${agent}** frequently used off-system colors (token adherence avg: ${avgToken.toFixed(1)}/10). ` +
        `The DESIGN.md token format may not be surfacing hex values clearly enough for this agent.`
      );
    }
    if (avgSemantic < 5) {
      findings.push(
        `**${agent}** misapplied token roles (semantic avg: ${avgSemantic.toFixed(1)}/10). ` +
        `The prose section may need stronger negative examples or role definitions.`
      );
    }
    if (avgProse < 5) {
      findings.push(
        `**${agent}** ignored prose rules (prose avg: ${avgProse.toFixed(1)}/10). ` +
        `This suggests agents treat the prose layer as optional context rather than enforceable rules.`
      );
    }
    if (avgToken >= 8 && avgSemantic >= 8) {
      findings.push(
        `**${agent}** showed strong design system adherence (token: ${avgToken.toFixed(1)}, semantic: ${avgSemantic.toFixed(1)}). ` +
        `DESIGN.md appears effective for this agent.`
      );
    }
  }

  if (findings.length === 0) {
    findings.push("All agents showed moderate adherence. Review detailed scores above for specifics.");
  }

  return findings.join("\n\n");
}
