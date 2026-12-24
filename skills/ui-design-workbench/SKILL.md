---
name: ui-design-workbench
description: Create or extend an offline UI design workbench, edit design tokens and components, generate implementation prompts, or apply exported design revisions across a project's clients.
---

# UI design workbench

Inspect the project's existing designs, client platforms, build commands, and applicable instructions. Preserve existing behavior and source material. Explain what you found, then make the requested change and show it in the browser.

## Set up

Run `node <skill-directory>/scripts/init.mjs <project-root>`. This creates `.ui/workbench/` and `.ui/workbench.html`. Existing workbench files cause the initializer to stop. If a design workbench already exists, inspect it and adapt it in place. The initializer adds `.ui/.gitignore` containing `*` only when no such file exists. Git continues tracking files it already tracks.

Replace the example data and generic preview with the project's real tokens, components, screens, states, flows, breakpoints, platforms and checks. Read [model and workflow](references/model.md). Use local or embedded assets so the resulting HTML opens offline. Rebuild with `node .ui/workbench/build.mjs` and open `.ui/workbench.html` directly in a browser.

## Design and implementation

Use stable IDs and an explicit dependency chain. Level 0 contains tokens, level 1 contains base controls and layouts, level 2 combines bases, level 3 combines components into screen states, and level 4 connects states and navigation. Adapt these boundaries to the project's actual platform needs. Ensure a shared property change reaches every relevant preview. Add interactive previews and fixture data for the requested flow. Map implementation paths and verification commands from the target project.

The browser exports a revision. Validate its design ID, schema, base revision, before values and value types before applying it. If the revision is stale, show the conflict and request the matching baseline. Apply accepted changes through the clients' normal entry points and run relevant checks. Update the design model after acceptance, rebuild, and report client changes and verification gaps.

Generate prompts for an item, level, or project. Include scope, dependencies, affected items, values, target paths and checks. Independent work may run in parallel when delegation is authorized. Integrate and verify dependencies before moving upward. Report the evidence for completed checks and identify failures and pending checks.
