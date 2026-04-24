---
version: alpha
name: "shadcn/ui"
description: "Default shadcn/ui design system — neutral slate base, single brand action color, accessible by default"

colors:
  background: "#ffffff"
  foreground: "#0a0f1a"
  card: "#ffffff"
  card-foreground: "#0a0f1a"
  popover: "#ffffff"
  popover-foreground: "#0a0f1a"
  primary: "#0f172a"
  primary-foreground: "#f8fafc"
  secondary: "#f1f5f9"
  secondary-foreground: "#0f172a"
  muted: "#f1f5f9"
  muted-foreground: "#64748b"
  accent: "#f1f5f9"
  accent-foreground: "#0f172a"
  destructive: "#ef4444"
  destructive-foreground: "#f8fafc"
  border: "#e2e8f0"
  input: "#e2e8f0"
  ring: "#0a0f1a"

rounded:
  sm: "0.125rem"
  md: "0.375rem"
  lg: "0.5rem"

spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "6": "1.5rem"
  "8": "2rem"

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.md}"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.destructive-foreground}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    rounded: "{rounded.lg}"
---

# shadcn/ui Design System

> Default shadcn/ui design system — neutral slate base, single brand action color, accessible by default.

## Overview

This is the default shadcn/ui design token set. The system is built on a neutral slate palette with a single high-contrast primary color for actions. All color pairs are designed to meet WCAG AA contrast requirements by default.

Agents must reference tokens by name, never by hard-coded hex values.

## Colors

The color system uses semantic names. Every surface token has a corresponding `foreground` token for text placed on it — always use them together.

### Surfaces & text

- `background`: `#ffffff` — page-level background. Use for the outermost container.
- `foreground`: `#0a0f1a` — primary text on `background`. Contrast: 19.2:1 (AAA).
- `card`: `#ffffff` — elevated surface for cards and panels.
- `card-foreground`: `#0a0f1a` — text on cards.
- `popover`: `#ffffff` — floating surfaces: dropdowns, tooltips, menus.
- `popover-foreground`: `#0a0f1a` — text in popovers.

### Brand

- `primary`: `#0f172a` — the single action color. Use for the most important interactive element on a screen. Do not use for decorative purposes.
- `primary-foreground`: `#f8fafc` — text/icons on `primary` backgrounds. Contrast: 16.8:1 (AAA).
- `secondary`: `#f1f5f9` — subdued action or supporting interactive elements.
- `secondary-foreground`: `#0f172a` — text on `secondary`.

### States

- `muted`: `#f1f5f9` — non-interactive backgrounds: code blocks, disabled fields, skeleton loaders.
- `muted-foreground`: `#64748b` — helper text, captions, placeholders. Contrast on background: 4.6:1 (AA).
- `accent`: `#f1f5f9` — hover state background for ghost/outline interactive elements.
- `accent-foreground`: `#0f172a` — text in accented states.
- `destructive`: `#ef4444` — irreversible, data-loss actions only (delete, remove, revoke). Never use for warnings.
- `destructive-foreground`: `#f8fafc` — text on destructive backgrounds.

### UI chrome

- `border`: `#e2e8f0` — dividers, input borders, card outlines.
- `input`: `#e2e8f0` — border color for form inputs specifically.
- `ring`: `#0a0f1a` — focus ring. Always apply to interactive elements for keyboard accessibility.

## Typography

Use system sans-serif stack. Maintain a modular scale — do not use arbitrary font sizes.

- Body text: 14–16px
- Label/helper: 12–13px, `muted-foreground` color
- Headings: 600 weight, `foreground` color

## Layout

Default spacing scale follows Tailwind's 4px base unit. Prefer steps of 2 (0.5rem increments). Avoid values outside the scale.

## Shapes

Border radii follow a three-step scale:
- `sm` (`0.125rem`): badges, tags, small pills
- `md` (`0.375rem`): buttons, inputs, dropdowns
- `lg` (`0.5rem`): cards, modals, dialogs

## Components

### button-primary
Use for the single primary CTA per screen. Background: `primary`. Text: `primary-foreground`. Include focus ring using `ring` color.

### button-secondary
Supporting actions. Lower visual weight than primary. Background: `secondary`. Text: `secondary-foreground`.

### button-destructive
Delete/remove flows only. Background: `destructive`. Text: `destructive-foreground`. Require confirmation before triggering.

### card
Container for grouped content. Background: `card`. Text: `card-foreground`. Border: `border`. Radius: `lg`.

## Do's and Don'ts

**Do**
- Use `primary` for one action per screen maximum.
- Pair every surface token with its `-foreground` counterpart for text.
- Use `muted-foreground` for placeholder, caption, and helper text.
- Apply `ring` color to all interactive elements for keyboard focus visibility.

**Don't**
- Hard-code hex colors. Always reference tokens.
- Use `destructive` for warnings — use `muted` or a custom warning token.
- Use `accent` as a brand color — it's an interaction state only.
- Skip the focus ring on interactive elements.
