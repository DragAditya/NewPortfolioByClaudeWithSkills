# Aditya Wagh · portfolio

A one-page portfolio built with Next.js (static export), GSAP + ScrollTrigger, Lenis and Three.js.

- **Intro:** the background is real source code from my projects, and my name is lit out of it. Move the cursor to light it up, click for a ripple.
- **Work:** Notchly, FitOS, PeerLock, Movement and AskMyDocs, each as three panels: the idea, the real screens (or an architecture diagram), and the hardest part.
- **Proof:** achievements as metal coins rendered in Three.js. Scroll and the coin flips to the next one; drag to spin it.
- **Contact:** the blue dot floods the page.

All facts live in `lib/content.ts` and come from my résumé, the project READMEs or the code.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in ./out
```

## Deploy on Render

`render.yaml` describes the whole site as a Render static site: build command, publish folder (`out`), Node 22 and the security headers.

1. Open https://render.com/deploy?repo=https://github.com/DragAditya/NewPortfolioByClaudeWithSkills and sign in with GitHub.
2. Check the service name, then click **Deploy Blueprint**.
3. The site address is set to `https://dragadi.is-a.dev`. If it moves, set `NEXT_PUBLIC_SITE_URL` to the real one under the service's **Environment** tab and redeploy. Do the same when you add a custom domain.

Every push to `claude/amazing-volta-sqam6i` redeploys automatically.

## Notes

- With "reduce motion" turned on, there's no smooth scrolling and no pinning, and every section shows its final state.
- Below 1100px wide the chapters stop pinning and the panels stack.
- `vercel.json` sets the security headers (CSP, HSTS, no framing, nosniff, referrer and permissions policies). The site has no forms, no database and no API keys.

## Résumé

The one-page résumé lives in `resume/resume.tex` and uses the same fonts (Geist, Geist Mono) and colours as the site. To rebuild it after an edit you need XeLaTeX (`texlive-xetex`), then:

```bash
npm run resume
```

That writes `public/resume.pdf`, which the site's Résumé buttons open. The phone number is left out on purpose because the file is public.
