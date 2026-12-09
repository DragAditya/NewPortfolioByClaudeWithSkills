# Website skills in this repo

Installed into `.claude/skills/` (project scope, so they come with the repo).
`skills-lock.json` records where each one came from. Update them with:

```bash
npx skills update -p -y
```

Restart Claude Code after installing or updating so it picks them up.
Claude picks the right skill by itself; you don't need to name them.

## What's installed, in install order

| # | Skill | Role | Source | Status |
|---|-------|------|--------|--------|
| 1 | Frontend Design | designer, before you build | anthropics/skills (`frontend-design`) | installed |
| 2 | Taste | designer, while it builds | Leonxlnx/taste-skill (`design-taste-frontend`) | installed |
| 3 | Impeccable | designer, after it's built | pbakaus/impeccable | installed from GitHub (its own `npx impeccable install` couldn't reach impeccable.style from the build machine) |
| 4 | UI UX Pro Max | designer, before you build | nextlevelbuilder/ui-ux-pro-max-skill (7 skills) | installed |
| 5 | GSAP skills | animator | greensock/gsap-skills (8 skills) | installed |
| 6 | Emil Kowalski's skills | animator | emilkowalski/skills (22 skills) | installed |
| 7 | Three.js skills | animator | cloudai-x/threejs-skills (13 skills) | installed |
| 8 | ThreeUI | library | MengTo/threeui | installed as an npm package (`@designcodeio/threeui`, with `react`, `react-dom` and `three` as its peers). It's a component library, not a skill. Run `npm install` after cloning. Browse sections at threeui.com |
| 9 | Meng To's Skills | library | MengTo/Skills (263 skills) | installed; a few upstream skills were skipped because their SKILL.md has broken YAML |

## Workflow

1. Pick a site you like for the feel (fonts, colours, spacing, motion).
   Places to look: Details.so, Awwwards, recent.design, Codrops, Hover States, SiteInspire.
2. Start with this prompt and fill in the brackets:

```
I want a one-page website for [what you sell] for [who buys it].

Here is a website I love: [link]. Study what makes it feel premium
(the fonts, colours, spacing and motion). Don't copy its content or its brand.

Before you write any code, write me a short design plan:
- one display font and one body font
- 4 to 6 colours that fit my brand
- the layout of each section
- the ONE moment on the page that should feel special
Show me the plan and wait for my OK.

Then build it. Use GSAP for the scroll animations and smooth scrolling.
If a section needs 3D, use Three.js or a ThreeUI component.

Rules:
- real images only, or clear placeholders I can swap later
- no made-up logos, numbers or customer reviews
- animation only where it adds something, and respect "reduce motion"
- it must look good on a phone

When it's done, review the page with Impeccable, fix what it finds,
and show me screenshots at desktop and phone width.
```

3. Before sharing, check three things:
   - Open it on a phone.
   - Turn on "reduce motion" and reload: the site should still work.
   - If you borrowed an idea, make it your own.

## Security notes

- No skill ships hard-coded keys or obfuscated code (checked at install).
- Some optional scripts call paid APIs (ElevenLabs, Gemini, muapi, UberLLM).
  They only run when asked and read keys from environment variables or a
  local `.env`, which `.gitignore` keeps out of git.
- Impeccable telemetry was turned off during install (`DO_NOT_TRACK=1`).
