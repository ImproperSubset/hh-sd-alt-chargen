# HH SD Alt Chargen

Foundry VTT module scaffold for experimenting with an alternate character-generation flow that plugs into the [Shadowdark RPG system](https://github.com/Muttley/foundryvtt-shadowdark). The project name keeps to the shorter “SD” prefix while acknowledging the official game it extends.

## What’s Included

- `module.json` already wired for Foundry v13+, with the Shadowdark system declared as a dependency and placeholders for your author details.
- Minimal JavaScript entry point in `scripts/module.js` and a helper stub in `scripts/lib/lib.js` ready for custom logic.
- Starter localisation and stylesheet files so UI text and styling can grow alongside the feature work.
- MIT licence plus lightweight release-action scaffolding inherited from the League template.

## Getting Started

1. **Update metadata** – Replace the placeholder author/contact fields in `module.json`, bump the version as needed, and adjust the repository URLs once you publish the code.
2. **Install locally** – Drop or symlink this folder into `Data/modules`, enable it inside a world that runs the Shadowdark system (`shadowdark`), and Foundry will enforce the dependency.
3. **Prototype features** – Extend the character generator by registering hooks in `scripts/module.js`, factoring shared utilities into `scripts/lib/` as they develop.
4. **Iterate quickly** – Run Foundry with `--watch` or lean on a browser auto-reload to pick up file changes while you iterate on the generator tweaks.

## Repository Layout

```
hh-sd-alt-chargen/
├── languages/           # Localisation bundles (English stub included)
├── scripts/             # Main entry module and support library file
├── styles/              # CSS scaffold for styling tweaks
├── LICENSE              # MIT licence from the template
├── README.md            # This guide
└── module.json          # Foundry manifest configured for SD alt chargen work
```

## Suggested Next Steps

- Define the exact generator changes you plan to implement (new UI, alternative stat arrays, automated roll options, etc.).
- Hook into Shadowdark-specific sheet or actor events (e.g. `Hooks.on("renderShadowdarkActorSheet", ...)`) to introduce alternate workflows.
- Expand `languages/en.json` so any new UI strings are localisation-ready.
- Adopt SCSS or additional build tooling if the character creator overhaul will need richer styling.
- Publish to a Git repository under your namespace and adapt the included GitHub Action to package releases once you’re ready to distribute.

Happy hacking!
