<p align="center"><a href="https://liberalmind.space/echo-demo/"><img src="./policy-flat-cover.svg" width="1000" alt="LiberalMind Robotics / ECHO Policy Flat / House 01 / 100 scenarios"></a></p>

<h1>ECHO / Policy Flat</h1>
<p><strong>House 01 · 100 runnable simulation scenarios</strong></p>
<p>The action catalog behind LiberalMind’s two-story House 01 demo. It bundles 100 numbered, bilingual scenarios and the runner that moves ECHO through the house.</p>
<p><a href="https://liberalmind.space/echo-demo/"><strong>Open House 01 ↗</strong></a> &nbsp;·&nbsp; <a href="./q4-script-catalog-v2.json">Browse the catalog</a> &nbsp;·&nbsp; <a href="./README.html">Full HTML edition</a></p>

<hr>
<h2>01 / What’s inside</h2>
<table>
<thead><tr><th>File</th><th>Role</th></tr></thead>
<tbody>
<tr><td><code>q4-script-catalog-v2.json</code></td><td>100 stable IDs, English and Russian titles, and executable scenario expressions.</td></tr>
<tr><td><code>q4-script-actions-v6-en.mjs</code></td><td>House 01 navigation, joint motion, contacts, and task-state changes.</td></tr>
<tr><td><code>q4-run-utilities-v1-en.mjs</code></td><td>Named-object approach and inspection, bilingual prompt matching, handheld cleanup, and composite chores.</td></tr>
<tr><td><code>inspect-policy.mjs</code></td><td>Dependency-free catalog inspector and integrity check.</td></tr>
<tr><td><code>SHA256SUMS.txt</code></td><td>Checksums for the release code and catalog.</td></tr>
</tbody>
</table>

<h2>02 / Run a scenario</h2>
<p>Open House 01 and enter a prompt under <strong>Run</strong>. Try <code>Brew a coffee</code>, <code>Wash the dishes</code>, <code>Go to the guitar</code>, or <code>Clean up</code>. Generic cleanup uses the handheld vacuum. The robot vacuum is a separate action.</p>
<p>To inspect the catalog offline, use Node.js 20+:</p>
<pre><code>node inspect-policy.mjs --check
node inspect-policy.mjs --list
node inspect-policy.mjs 008</code></pre>
<p>The JSON catalog can be read on its own. The motion runner needs the House 01 <code>echoDirectRig</code>, <code>echoGroundRig</code>, two-floor navigation map, and object/contact APIs. The bundle does not ship a 3D engine, physical robot driver, or model weights.</p>

<h2>03 / From prompt to motion</h2>
<ol>
<li>The demo resolves a named-object command locally or asks Gemma Q4 to select a scenario ID.</li>
<li>The House 01 runner executes the path and joint motions and checks scene state.</li>
<li>Camera stills and Gemma’s observations are shown separately; they do not drive the scripted motion.</li>
<li>Train rehearses a task in the simulator without updating weights.</li>
</ol>

<h2>04 / Verification &amp; limits</h2>
<p>The smoke check covers 100 unique IDs and verifies that the handheld and robot vacuum are separate actions. Live browser checks covered representative cases, including cross-floor approach, handheld cleaning, and returning the vacuum to its dock. This is a scripted simulation catalog, not a learned checkpoint, VLA adapter, or physical-robot benchmark.</p>
<hr>
<p><strong>LiberalMind</strong> · ECHO Research</p>