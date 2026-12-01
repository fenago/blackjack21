---
name: 21st-dev-integration
description: Installs and adapts components from 21st.dev (React, Tailwind CSS, shadcn-style registry) into Blackjack21 - adding them via the shadcn CLI with the component's registry URL, moving them to src/components/21st, theming them to our tokens, stripping unneeded dependencies, and recording source and license in the component manifest. Use when Lumen's component manifest lists a 21st.dev component or when adding any 21st.dev component.
---

# 21st.dev Integration (Nova)

21st.dev publishes community React + Tailwind components through a shadcn-compatible registry. Each component page shows its exact install command; copy it from there.

## Install pattern
```bash
npx shadcn@latest add "https://21st.dev/r/<author>/<component>"
```
- Some components or accounts require a 21st.dev API key or have free-tier copy limits; if the command fails with an auth error, stop and ask Ace to get Dr. Lee's decision - never paste keys into the repo.
- If the CLI path fails, use the page's copy-code option and paste manually.

## Integration workflow
```
21st.dev component:
- [ ] 1. Confirm it is in docs/ui/component-manifest.md with license cleared by Lumen
- [ ] 2. Install; move the file(s) to src/components/21st/<name>.tsx
- [ ] 3. Review new dependencies in package.json; remove unused ones
- [ ] 4. Replace hard-coded colors, radii, shadows with our tokens
- [ ] 5. Replace any framer-motion import with Motion if the API matches (check motion.dev docs)
- [ ] 6. Add reduced-motion and reduced-transparency handling
- [ ] 7. Keyboard + screen-reader check; fix
- [ ] 8. Header comment: source URL, author, license, date added, local modifications
- [ ] 9. Update the manifest row status to "integrated"
```

## Pitfalls
- Components may assume Next.js (`"use client"`, `next/image`, `next/link`) - remove or replace with plain React equivalents.
- Duplicate shadcn primitives: if the component re-adds `button.tsx` etc., keep our existing version.

Handoff: integrated component -> Vera (visual-regression, accessibility-testing); manifest -> Lumen.
