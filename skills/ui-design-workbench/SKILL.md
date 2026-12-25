---
name: ui-design-workbench
description: Create or extend an offline UI design workbench, edit design tokens and components, generate implementation prompts, or apply exported design revisions across a project's clients.
---

# UI design workbench

Inspect the project's existing designs, client platforms, build commands, and applicable instructions. Preserve existing behavior and source material. Explain what you found, then make the requested change and show it in the browser.

## Set up

Run `node <skill-directory>/scripts/init.mjs <project-root>`. This creates `.ui/workbench/`, `.ui/workbench.html`, and `.ui/navigation.html`. The initializer stops if any of these paths exists. If a design workbench already exists, inspect it and adapt it in place. The initializer adds `.ui/.gitignore` containing `*` only when no such file exists. Git continues tracking files it already tracks.

Replace the example data and generic preview with the project's real tokens, components, screens, states, flows, breakpoints, platforms and checks. Read [model and workflow](references/model.md). Use local or embedded assets so the resulting HTML opens offline. Rebuild with `node .ui/workbench/build.mjs` and open `.ui/workbench.html` directly in a browser.

## Design and implementation

Use stable IDs and an explicit dependency chain. Level 0 contains tokens, level 1 contains base controls and layouts, level 2 combines bases, level 3 combines components into screen states, and level 4 connects states and navigation. Adapt these boundaries to the project's actual platform needs. Ensure a shared property change reaches every relevant preview. Add interactive previews and fixture data for the requested flow. Map implementation paths and verification commands from the target project.

The browser exports a revision. Validate its design ID, schema, base revision, before values and value types before applying it. If the revision is stale, show the conflict and request the matching baseline. Apply accepted changes through the clients' normal entry points and run relevant checks. Update the design model after acceptance, rebuild, and report client changes and verification gaps.

Generate prompts for an item, level, or project. Include scope, dependencies, affected items, values, target paths and checks. Independent work may run in parallel when delegation is authorized. Integrate and verify dependencies before moving upward. Report the evidence for completed checks and identify failures and pending checks.

## Preview canvas

Use the shared dotted canvas for screen previews. Preserve free panning by background drag, middle mouse button, and keyboard arrows. Verify Reset view and check that screen controls still respond inside each frame.

Keep controls to collapse Layers and Properties, toggle the device previews, and focus the canvas. Keep at least one preview visible. Check that exiting focus restores the previous panel choices.

Keep scroll zoom centered on the pointer, add accessible zoom buttons, and reset both zoom and pan with Reset view.

Use the compact project bar for revision actions. Keep the two inspector panels independently scrollable and keep the area above the artboards clear. Fit must include device labels and the full visible artboards, with a stable 360 px phone viewport.

Use the dark workspace tokens for the editor shell while keeping preview colors independent. Keep artboards grouped by screen, with Mobile, Tablet, Desktop, and Extra-wide stacked vertically. Verify drawer handles by mouse and keyboard. In Inspect mode, canvas selection should update Layers, the breadcrumb and inspector without activating preview controls. Switch to Interact to test the preview. At low zoom, use the dot-grid overview, then zoom in or use Fit selection to recover.

Keep the canvas top edge clear. Float only zoom in and out at the bottom right and place other view actions in the workspace header’s View menu. Show separate Theme and RTL switches in the header. Apply both only to the project artboards and keep dark as the starter default.

## Design views

Use Tokens for model-backed swatches, editable values and usage. Use Elements for reusable controls and their states, and Components for assembled previews rendered from the same model and markup as Screens. Keep the four views linked, with Navigation as a standalone offline journey board. Define real transitions in the model with source, destination, trigger, condition and result. Keep a single node per screen and separate the visual paths for forward and return transitions. Highlight outgoing paths and destinations when a screen is selected. Verify Fit, keyboard selection, zoom, panning, transition details, and Clear selection in the generated board.
