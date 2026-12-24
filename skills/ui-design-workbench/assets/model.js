"use strict";

globalThis.UIDesign = (() => {
  function validValue(spec, value) {
    switch (spec.type) {
      case "number":
        return Number.isInteger(value) && value >= spec.min && value <= spec.max;
      case "color":
        return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
      case "text":
        return typeof value === "string" && value.trim().length > 0 && value.length <= spec.max;
      case "choice":
        return typeof value === "string" && Object.hasOwn(spec.options, value);
      default:
        return false;
    }
  }

  function index(model) {
    const items = new Map(model.items.map(item => [item.id, item]));
    if (model.schemaVersion !== 1 || items.size !== model.items.length) {
      throw new Error("Unsupported design schema or duplicate item ID.");
    }

    for (const item of items.values()) {
      if (!Number.isInteger(item.level) || !model.levels[item.level]) {
        throw new Error(`Invalid level for ${item.id}.`);
      }
      for (const dependency of item.uses ?? []) {
        if (items.get(dependency)?.level !== item.level - 1) {
          throw new Error(`${item.id} must use items from the previous level: ${dependency}.`);
        }
      }
      for (const [name, spec] of Object.entries(item.properties ?? {})) {
        if (!validValue(spec, spec.value)) throw new Error(`Invalid baseline for ${item.id}.${name}.`);
        if (spec.target && !Object.hasOwn(model.targets, spec.target)) {
          throw new Error(`Unknown platform for ${item.id}.${name}.`);
        }
        for (const id of spec.affects ?? []) {
          if (!items.get(id)?.uses?.includes(item.id)) {
            throw new Error(`Invalid property dependency for ${item.id}.${name}: ${id}.`);
          }
        }
      }
      for (const state of Object.values(item.routes ?? {})) {
        if (item.level !== 4 || !(item.uses ?? []).includes(state)) {
          throw new Error(`Invalid route from ${item.id} to ${state}.`);
        }
      }
    }
    return items;
  }

  const key = (id, property) => `${id}.${property}`;
  const valueOf = (item, property, draft) =>
    draft.get(key(item.id, property)) ?? item.properties[property].value;

  function changes(model, draft) {
    return model.items.flatMap(item => Object.entries(item.properties ?? {}).flatMap(([property, spec]) => {
      const after = valueOf(item, property, draft);
      return after === spec.value ? [] : [{ id: item.id, property, before: spec.value, after }];
    }));
  }

  function createRevision(model, draft) {
    return {
      schemaVersion: model.schemaVersion,
      designId: model.id,
      baseRevision: model.revision,
      changes: changes(model, draft)
    };
  }

  function readRevision(model, revision) {
    if (revision?.schemaVersion !== model.schemaVersion || revision.designId !== model.id ||
        typeof revision.baseRevision !== "string" || !Array.isArray(revision.changes)) {
      throw new Error("This file is not a revision for this design.");
    }
    if (revision.baseRevision !== model.revision) {
      throw new Error("This revision starts from a different design. Open its matching workbench before importing it.");
    }

    const items = index(model);
    const draft = new Map();
    for (const change of revision.changes) {
      if (!change || typeof change.id !== "string" || typeof change.property !== "string") {
        throw new Error("The revision contains an invalid edit.");
      }
      const fields = items.get(change.id)?.properties ?? {};
      const id = key(change.id, change.property);
      if (!Object.hasOwn(fields, change.property) || draft.has(id)) {
        throw new Error(`Unknown or duplicate property: ${id}.`);
      }
      const spec = fields[change.property];
      if (change.before !== spec.value || change.after === spec.value || !validValue(spec, change.after)) {
        throw new Error(`Invalid edit for ${id}.`);
      }
      draft.set(id, change.after);
    }
    return draft;
  }

  function closure(model, ids, direction) {
    const result = new Set(ids);
    const ordered = [...model.items].sort((a, b) => direction === "uses" ? b.level - a.level : a.level - b.level);
    for (const item of ordered) {
      const uses = item.uses ?? [];
      if (direction === "uses" && result.has(item.id)) uses.forEach(id => result.add(id));
      if (direction === "used-by" && uses.some(id => result.has(id))) result.add(item.id);
    }
    return model.items.filter(item => result.has(item.id));
  }

  function affectedItems(model, edits) {
    const items = index(model);
    const result = new Set();
    for (const { id, property } of edits) {
      result.add(id);
      const inputs = items.get(id).properties[property].affects ?? [id];
      closure(model, inputs, "used-by").forEach(item => result.add(item.id));
    }
    return model.items.filter(item => result.has(item.id));
  }

  function targetPath(model, target, file) {
    return file.startsWith("@") ? file.slice(1) : model.targets[target].root + file;
  }

  function buildPrompt(model, draft, selected, scope, target) {
    const picked = model.items.filter(item => scope === "project" ||
      (scope === "level" && item.level === selected.level) ||
      (scope === "item" && item.id === selected.id));
    const pickedIds = new Set(picked.map(item => item.id));
    const targets = Object.keys(model.targets).filter(id => target === "all" || target === id);
    const possibleEdits = changes(model, draft).filter(change => pickedIds.has(change.id));
    const items = index(model);
    const editTarget = change => items.get(change.id).properties[change.property].target;
    const edits = possibleEdits.filter(change => !editTarget(change) || targets.includes(editTarget(change)));
    const observed = scope === "item" && edits.length ? affectedItems(model, edits) :
      closure(model, pickedIds, "used-by");
    const required = closure(model, pickedIds, "uses").filter(item => !pickedIds.has(item.id));
    const scopeLabel = { item: selected.label, level: model.levels[selected.level], project: model.title }[scope];
    const lines = [
      `# Apply a design revision · ${scopeLabel}`,
      "",
      `Scope: ${scope}`,
      `Design: ${model.id} · schema ${model.schemaVersion} · base ${model.revision}`,
      `Targets: ${targets.map(id => model.targets[id].label).join(", ")}`,
      "",
      "Use the ui-design-workbench skill. Read .ui/workbench/design.json, the matching exported revision if available, and the project's design references before editing. Check the baseline and before values. If there is a mismatch, report it and ask for the matching revision.",
      "",
      "## Changes",
      ...(edits.length ? edits.map(change => {
        const platform = editTarget(change);
        const qualifier = platform ? ` (${model.targets[platform].label} only)` : "";
        return `- ${key(change.id, change.property)}: ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}${qualifier}`;
      }) : ["- No edited values for the selected scope and targets. Review the current design against the listed target code and report any differences before making a change."]),
      "",
      "## Design items",
      ...picked.map(item => `- L${item.level} ${item.id}${item.uses?.length ? ` uses ${item.uses.join(", ")}` : ""}`),
      `Read dependencies: ${required.map(item => item.id).join(", ") || "none"}`,
      `Verify affected items: ${observed.map(item => item.id).join(", ")}`,
      "",
      "## Target files",
      ...targets.flatMap(id => [
        `### ${model.targets[id].label}`,
        ...Array.from(new Set(observed.flatMap(item => (item.paths?.[id] ?? []).map(file => targetPath(model, id, file)))))
          .map(file => `- ${file}`)
      ]),
      "",
      "## Checks",
      "- [ ] Verify the affected screens, states, interactions, themes, and platform layouts.",
      ...targets.flatMap(id => model.targets[id].checks.map(check => `- [ ] Run \`${check}\`.`)),
      "- [ ] Show before and after values, affected screens, client diffs, and evidence for each completed check. List any failed or pending checks. Follow the project approval rules."
    ];

    if (scope !== "item") {
      lines.push("", "Work from lower levels up. Parallelize independent items or client targets with disjoint files only when delegation is authorized. Integrate and verify each level before starting work that depends on it.");
    }
    return lines.join("\n");
  }

  return { validValue, index, key, valueOf, changes, createRevision, readRevision, affectedItems, targetPath, buildPrompt };
})();
