# Design model and workflow

The project-local `.ui/workbench/design.json` is the baseline. Its `items` contain stable IDs, a `level` from 0 to 4, `uses` for dependencies, and optional editable `properties`. Each property has a label, a type (`color`, `number`, `text`, or `choice`), and a baseline `value`. Numeric fields also use `min` and `max`; choice fields have an `options` object. `targets` describes each client's name, root, and checks. Item `paths` map target IDs to relevant client files. `preview` lists screen states and their constituent design item IDs.

The starter uses a generic card preview to demonstrate editing and handoff. Replace the example data and implement the requested components and navigation in `.ui/workbench/app.js`. Build dependent pieces using the same model values. For example, a color token can feed a button, the button can feed a card, and the card can appear in several screen states. Avoid copying values between renderers.

Run `node .ui/workbench/build.mjs` after editing source. Run `node .ui/workbench/build.mjs --check-revision path/to/revision.json` to validate an exported revision and print the changes. A revision records the design ID, base hash, and each changed item's property, prior value, and new value. The browser validates the whole revision before replacing the draft.

Browser changes are a draft until exported. Import the revision to resume work. Project files under `.ui` may be ignored, so share them or retain them separately when another checkout needs them. A browser preview models client appearances and interactions. Applying a design to actual clients requires their implementations and checks.
