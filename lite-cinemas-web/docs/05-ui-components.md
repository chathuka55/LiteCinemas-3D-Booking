# 05 · UI components, animation and design

## Design tokens (src/app/globals.css)
Night hall `--bg #0c0c11`, panels `--panel #13131a`, seat-velvet red `--red #d3202f` / `--red2 #ff4757`,
screen glow `--glow #a9c2ff`, success `--ok #35d07f`. Fonts: **Oswald** (display, `font-display`) + **Inter** (body),
installed locally via `@fontsource` (no network needed at build time).

## React Bits (src/components/reactbits/) — copied from github.com/DavidHDev/react-bits (TS + Tailwind variants)
| Component | Used in |
|---|---|
| LightRays | Home hero background |
| SplitText (GSAP SplitText) | Home hero headline |
| ShinyText | Hero badge |
| Magnet + StarBorder | "Book tickets" CTA |
| SpotlightCard | Film cards (home + show picker) |
| CountUp | "Hall 1 in numbers" |
| FadeContent | "How it works" steps |
| ClickSpark | Whole app (red sparks on click) |
| Aurora, BlurText, GradientText, AnimatedContent, TiltedCard | available, not used yet |
Licence: MIT + Commons Clause (`src/components/reactbits/LICENSE.md`) — fine inside this site; don't resell the components.
To add more: copy from the repo's `src/ts-tailwind/<Category>/<Name>/<Name>.tsx`, or on your PC
`npx shadcn@latest add https://reactbits.dev/r/<Name>-TS-TW`.

## 21st.dev
21st.dev could not be reached from the build machine, so `src/components/ui/` has hand-written components in the same
style: `ShimmerButton`, `Chip`, `Stepper` (GSAP underline), `Dialog` (GSAP pop-in). To pull real ones on your PC:
`npx shadcn@latest add "https://21st.dev/r/<author>/<component>"` (copy the command from the component page), then
replace the matching file in `src/components/ui/`.

## GSAP
- Camera fly-to between seats (`CameraRig` in `HallScene.tsx`, `power3.inOut`, 1.7 s, small arc)
- Stepper underline, Dialog pop-in, Now-showing cards (ScrollTrigger stagger), SplitText headline
- Register plugins once per file: `gsap.registerPlugin(ScrollTrigger, useGSAP)`; animate inside `useGSAP` with a `scope`.

## "uberdesign" prompts
The brief mentioned "uberdesign free design prompts". It was not clear which site that is; `docs/07-design-prompts.md`
has ready-to-use prompts for generating more screens in the same style. Add the link here once confirmed.
