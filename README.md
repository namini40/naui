# NAUI

NAUI is an AI skill and an offline HTML workbench starter for designing interfaces across platforms. The skill guides an agent through a project's tokens, base components, combined components, screen states, and navigation, then helps apply design revisions to the project's clients.

## Install and start

For a version available on npm, run these commands inside your project:

```sh
npx --package @namini40/naui naui install-skill
npx --package @namini40/naui naui init
```

The first command copies the skill to `.agents/skills/ui-design-workbench/`. Start a new agent session so it can discover the skill. The second creates `.ui/workbench.html`, `.ui/navigation.html`, and their source under `.ui/workbench/`. Open the workbench directly in a browser and use the Navigation link to open the journey board.

Ask your agent:

> Use the ui-design-workbench skill to inspect this project and adapt the workbench to its design, clients, and screens.

The starter includes Tokens, Elements, Components, and Screens views. The Screens canvas supports panning, zoom, Fit, inspection drawers, and Mobile through Extra-wide previews. The Theme and RTL switches affect the artboards. The Navigation board shows the screens and transitions defined in the model and explains each selected transition.

The sample card uses local fixtures. Adapt the design model and previews to your project, then use revision export, import, and implementation prompts to carry the design into your clients.

The generated HTML runs offline. Creating or rebuilding it requires Node.js 18 or newer. The initializer adds `.ui/.gitignore` with `*` when it does not exist. Git continues tracking any files that were already tracked. Back up or share local workbench sources and revisions if other people need them.

## Work with a revision

Edit a property, export the revision, and give the file to your agent. The agent can check it against the current baseline from the project root:

```sh
node .ui/workbench/build.mjs --check-revision path/to/design-revision.json
```

The workbench generates prompts for one item, a level, or the project. Its prompts include target paths and checks once the agent has mapped them for your project.

## Develop locally

```sh
npm pack
npx --package ./namini40-naui-0.2.0.tgz naui --help
```

Review the package contents with `npm pack --dry-run` before publishing. NAUI is available under the MIT license.
