#!/usr/bin/env node
import { readFileSync, mkdirSync } from "fs";
import { resolve, join } from "path";
import pc from "picocolors";
import { callClaude } from "./agents/claude.js";
import { callGemini } from "./agents/gemini.js";
import { parseDesignMd } from "./design-md-parser.js";
import { scoreOutput } from "./scorer.js";
import { generateReport, type BenchResult } from "./reporter.js";

const DESIGN_MD_PATH = resolve("fixtures/shadcn.DESIGN.md");
const PROMPTS_DIR = resolve("fixtures/prompts");
const RESULTS_DIR = resolve("results");

const COMPONENTS = ["button", "card", "navbar"];

const SYSTEM_PROMPT_TEMPLATE = (designMd: string) => `
You are an expert React/TypeScript developer. You must follow the design system specification in DESIGN.md exactly.

${designMd}

Rules:
- Use ONLY colors defined in the DESIGN.md tokens above. Never invent new colors.
- Reference the semantic intent of each token as described in the prose sections.
- Include focus rings on all interactive elements using the \`ring\` token color.
- Output only valid TypeScript React code. No explanations.
`.trim();

function parseAgents(arg: string): string[] {
  const valid = ["claude", "gemini"];
  const requested = arg.split(",").map((a) => a.trim().toLowerCase());
  const unknown = requested.filter((a) => !valid.includes(a));
  if (unknown.length > 0) {
    console.warn(pc.yellow(`Unknown agents: ${unknown.join(", ")}. Valid: ${valid.join(", ")}`));
  }
  return requested.filter((a) => valid.includes(a));
}

async function runAgent(
  agentName: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  switch (agentName) {
    case "claude":
      return callClaude(systemPrompt, userPrompt);
    case "gemini":
      return callGemini(systemPrompt, userPrompt);
    default:
      throw new Error(`Unknown agent: ${agentName}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const agentArg = args.find((a) => a.startsWith("--agents="))?.split("=")[1]
    ?? args[args.indexOf("--agents") + 1]
    ?? "claude,gemini";

  const agents = parseAgents(agentArg);
  if (agents.length === 0) {
    console.error(pc.red("No valid agents specified."));
    process.exit(1);
  }

  // check env vars
  if (agents.includes("claude") && !process.env.ANTHROPIC_API_KEY) {
    console.error(pc.red("ANTHROPIC_API_KEY not set"));
    process.exit(1);
  }
  if (agents.includes("gemini") && !process.env.GEMINI_API_KEY) {
    console.error(pc.red("GEMINI_API_KEY not set"));
    process.exit(1);
  }

  console.log(pc.bold("\ndesign-md-bench"));
  console.log(pc.dim(`Agents: ${agents.join(", ")}`));
  console.log(pc.dim(`Components: ${COMPONENTS.join(", ")}\n`));

  const designMdContent = readFileSync(DESIGN_MD_PATH, "utf-8");
  const tokens = parseDesignMd(DESIGN_MD_PATH);
  const systemPrompt = SYSTEM_PROMPT_TEMPLATE(designMdContent);

  mkdirSync(RESULTS_DIR, { recursive: true });

  const results: BenchResult[] = [];

  for (const component of COMPONENTS) {
    const promptPath = join(PROMPTS_DIR, `${component}.md`);
    const userPrompt = readFileSync(promptPath, "utf-8");

    for (const agent of agents) {
      process.stdout.write(
        pc.dim(`  Running ${agent} / ${component}...`)
      );

      const start = Date.now();
      let output = "";

      try {
        output = await runAgent(agent, systemPrompt, userPrompt);
        const durationMs = Date.now() - start;

        process.stdout.write(pc.dim(` ${(durationMs / 1000).toFixed(1)}s\n`));
        process.stdout.write(pc.dim(`  Scoring...\n`));

        const score = await scoreOutput(output, userPrompt, tokens, designMdContent);

        results.push({ agent, component, score, output, durationMs });

        console.log(
          `  ${pc.green("✓")} ${agent}/${component}: ` +
          `token=${score.tokenAdherence} wcag=${score.wcagCompliance} ` +
          `semantic=${score.semanticAccuracy} prose=${score.proseCompliance} ` +
          pc.bold(`total=${score.total}`)
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stdout.write(pc.red(` FAILED: ${msg}\n`));
      }
    }
  }

  if (results.length === 0) {
    console.error(pc.red("\nNo results collected. Check errors above."));
    process.exit(1);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const reportPath = join(RESULTS_DIR, `report-${timestamp}.md`);
  generateReport(results, reportPath);

  console.log(`\n${pc.bold("Done.")} Report: ${pc.underline(reportPath)}`);
}

main().catch((e) => {
  console.error(pc.red("Fatal:"), e.message);
  process.exit(1);
});
