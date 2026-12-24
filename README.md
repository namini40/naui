# NAUI

NAUI is an AI skill and an offline HTML workbench starter for designing interfaces across platforms. The skill guides an agent through a project's tokens, base components, combined components, screen states, and navigation, then helps apply design revisions to the project's clients.

## Install and start

After the package is published to npm, run these commands inside your project:

```sh
npx --package @namini40/naui naui install-skill
npx --package @namini40/naui naui init
```

The first command copies the skill to `.agents/skills/ui-design-workbench/`. Start a new agent session so it can discover the skill. The second creates `.ui/workbench.html` and its source under `.ui/workbench/`. Open the HTML directly in a browser.

Ask your agent:

> Use the ui-design-workbench skill to inspect this project and adapt the workbench to its design, clients, and screens.

The starter shows a sample card and demonstrates edits, revision export and import, and implementation prompts. The agent needs to model your actual project and build its previews. The browser previews use local fixtures. Implementing the design in client apps requires the agent to edit and verify each client.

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
npx --package ./namini40-naui-0.1.0.tgz naui --help
```

Review the package contents with `npm pack --dry-run` before publishing. NAUI is available under the MIT license.
