# ECHO / Policy Flat
### House 01 · 100 runnable simulation scenarios

**A flat action catalog, not a trained checkpoint.** This release contains all 100 fixed action entries used in the LiberalMind House 01 browser demo, with English and Russian labels, the simulator action runner, and optional direct commands for walking up to or inspecting named scene objects.

[Open House 01](https://liberalmind.space/echo-demo/) · [Open the styled HTML README](./README.html) · [Browse the 100 actions](./q4-script-catalog-v2.json)

## What is included

| File | Role |
| --- | --- |
| `q4-script-catalog-v2.json` | 100 numbered entries, each with a stable ID, two titles and an executable scenario expression |
| `q4-script-actions-v6-en.mjs` | Scenario execution against the House 01 rig; includes joint motions, navigation, contact and scene-state checks |
| `q4-run-utilities-v1-en.mjs` | Direct object approach and inspection, bilingual prompt matching, handheld cleanup, and a few composite chores |
| `inspect-policy.mjs` | Dependency-free catalog inspection and integrity smoke check |
| `SHA256SUMS.txt` | Byte-level hashes for the included code and catalog |

## Try a scenario

Open House 01 and enter a prompt under **Run**. For example, try `Brew a coffee`, `Wash the dishes`, `Go to the guitar`, or `Clean up`. A generic cleanup uses the handheld vacuum. The robot vacuum is a separate, explicit action.

For offline catalog inspection, use Node.js 20+:

```sh
node inspect-policy.mjs --check
node inspect-policy.mjs --list
node inspect-policy.mjs 008
```

The catalog can also be loaded as JSON without running any simulator. The browser runner needs House 01's `echoDirectRig`, `echoGroundRig`, its two-floor navigation map, and its scene-specific object and contact APIs. This bundle does not provide a standalone 3D engine, a physical robot driver, hosted service credentials, or model weights.

## Control flow

1. A direct object command can resolve a named target locally. Otherwise the deployed demo can ask Gemma Q4 to pick a scenario ID from the catalog.
2. The simulator runner handles paths, joint motions, object state and task-specific checks.
3. Camera stills and Gemma's public observations are separate from the scripted motion. They are not a learned feedback controller.
4. Train is a bounded simulator rehearsal. It does not update model weights.

## Verification and limits

The release smoke check validates 100 unique IDs and the separate handheld/robot-vacuum operations. Browser checks of the site covered representative cases, including cross-floor approach, handheld cleaning, return to dock, and selected household chores. These are not measurements of all 100 tasks, real hardware performance, or autonomous generalization. This package is independent of historical Grounded R3 weights and does not contain a VLA adapter. Use only in simulation.

**LiberalMind · ECHO Research**
