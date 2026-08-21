# Nasi Forge

**We forge digital solutions for growth-ready organizations.**

Nasi Forge is a digital studio in Kuala Lumpur, Malaysia, established 2022. We build web and
mobile products, and we advise organizations on how to plan, run and communicate the digital
projects they depend on.

This repository holds the source of our website, **[nasiforge.github.io](https://nasiforge.github.io/)**.

---

## What we do

**Web & mobile development**
Standalone apps, add-ons and plugins.

**Digital project consultation**
A strategy set by your goals and resources.

**Digital communication consultation**
Kept running to plan.

## Team

| | | |
|---|---|---|
| **Jeannette Goon** | Supreme Ruler | Partner since 2022. Strategy and product. |
| **Faris Roslan** | CTO | Full-stack developer. Builds the things. |
| **Rudzainy Rahman** | Project Manager | UI/UX and Rails. Keeps the work shipping. |

## Work

**[sama2.my](https://sama2.my)** — a link-in-bio platform, built and run in-house.

## Contact

<hello@nasiforge.com>

Kuala Lumpur, Malaysia
Nasi Forge PLT · Reg. No. 202204001348 (LLP0031626-LGN)

---

## About this repository

The site is one hand-written page. No framework, no bundler, no build step, no npm — the only
third-party request it makes is Google Fonts.

**Run it locally** from the project root:

```
python3 -m http.server 4567
```

Then open <http://localhost:4567>. Any static file server works; edit the files and reload.

**Deploying** happens automatically: every push to `main` publishes to GitHub Pages at
<https://nasiforge.github.io/>. The file layout, the design provenance, the porting notes and
the steps for moving to a custom domain are all in **[docs/website.md](docs/website.md)**.
