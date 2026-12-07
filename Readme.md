# Anupam Uppuluri — Portfolio

Personal portfolio for Anupam Uppuluri, Site Reliability Engineer / DevOps Engineer.

## Structure

- `index.html` — single-page portfolio: hero, kinetic marquee, about, experience, skills, projects, interactive console, education, contact.
- `Anupam-about.html` — full profile with complete role history.
- `styles.css` — shared design system (dark theme, responsive down to small mobile) with editorial serif accents, film grain, oversized section numerals, a kinetic marquee, CI/CD pipeline animation, terminal line reveal, timeline flow and hover micro-interactions.
- `js/scripts.js` — vanilla JS: mobile navigation, scroll progress, reveal animations, count-up metrics, active section highlighting, an interactive hero topology canvas, expandable experience milestones, a skills-to-work explorer, project build notes, clickable architecture diagrams and a read-only command shell with Tab completion.

## Interactions

- The console supports `help`, `about`, `stack`, `experience`, `projects`, `impact`, `automation`, `contact` and `clear`. `Tab` completes commands, `↑`/`↓` walk history, and `Ctrl`/`⌘` + `K` focuses the input.
- Experience milestones expand as `<details>` elements, so they work with the keyboard and without JavaScript.
- Skills are buttons that highlight the matching experience milestones and project.
- The project card opens build notes; the "How it runs" steps and the Azure component map are clickable.
- The contact email has a copy-to-clipboard button with an inline confirmation, and the console link focuses the shell input.
- `prefers-reduced-motion` disables the typing effect and decorative motion.
- `assets/Anupam_Uppuluri_Resume.pdf` — downloadable resume.

## Editing content

Content is plain HTML in the two pages; no build step or dependencies. Open `index.html`
in a browser, or serve the folder with any static server.

## Deploy

Published with GitHub Pages from the repository root.
