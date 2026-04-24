# design-md-bench

Benchmark how faithfully AI coding agents follow a [`DESIGN.md`](https://github.com/google-labs-code/design.md) design system specification.

Feeds the same DESIGN.md + component tasks to Claude and Gemini, then scores each output on four dimensions.

## Scoring dimensions

| Dimension | Weight | What it measures |
|-----------|--------|-----------------|
| Token adherence | 30% | % of used hex colors that are actual DESIGN.md tokens (not invented values) |
| WCAG compliance | 20% | % of foreground/background pairs that pass contrast checks |
| Semantic accuracy | 30% | LLM judge: did the agent use tokens for their intended role? |
| Prose compliance | 20% | LLM judge: did the agent follow the prose rules (focus rings, one primary, etc.)? |

## Quickstart

```bash
npm install

export ANTHROPIC_API_KEY=sk-ant-...
export GEMINI_API_KEY=AI...

# run all agents on all components
npm run bench:all

# or individual agents
npm run bench:claude
npm run bench:gemini
```

Results land in `results/report-<timestamp>.md`.

## What gets tested

Three components, each designed to probe a different aspect of the spec:

- **Button** — variant system (`primary`, `secondary`, `destructive`), focus ring, border radius
- **Card** — surface token pairing, muted helper text, destructive action in footer
- **Navbar** — multi-token composition, hover state (`accent`), CTA button, focus ring

## Design system: shadcn/ui

The fixture [`fixtures/shadcn.DESIGN.md`](fixtures/shadcn.DESIGN.md) is the default shadcn/ui token set, encoded in DESIGN.md format. It includes:
- 14 semantic color tokens with WCAG annotations
- 3-step border radius scale
- Component specs for button variants and card
- Do's and Don'ts prose rules

The shadcn DESIGN.md was generated using [tailwind-to-design-md](../tailwind-to-design-md).

## Adding agents

Add a new file to `src/agents/`, export `callYourAgent(systemPrompt, userPrompt): Promise<string>`, and wire it into the `runAgent` switch in `src/index.ts`.

## Adding design systems

Drop a new `*.DESIGN.md` into `fixtures/` and update `DESIGN_MD_PATH` in `src/index.ts`.

## Related

- [google-labs-code/design.md](https://github.com/google-labs-code/design.md) — the spec
- [tailwind-to-design-md](../tailwind-to-design-md) — generate DESIGN.md from Tailwind configs
