// The bench: one body on the stage, with every number of its recipe to hand.

import { STUDIES, type Recipe } from '../body/shell';
import { createStage, growBody, type Body, type Part } from '../stage/stage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = createStage($<HTMLCanvasElement>('bench'));

let body: Body | null = null;
let showing: Part = 'whole';
let recipe: Recipe = structuredClone(STUDIES.folds);
let growing = 0;

const FIELDS = ['seed', 'cells', 'rib', 'flat', 'web', 'inner', 'ports', 'spikes', 'reach', 'grade', 'res'] as const;
const FORMS = ['lobes', 'fold', 'bump', 'taper', 'twist', 'bend', 'open'] as const;

function show() {
  for (const k of FIELDS) $<HTMLInputElement>(`f-${k}`).value = String(recipe[k]);
  for (const k of FORMS) $<HTMLInputElement>(`f-${k}`).value = String(recipe.form[k]);
  recipe.form.stretch.forEach((v, i) => ($<HTMLInputElement>(`f-s${i}`).value = String(v)));
}

function read() {
  for (const k of FIELDS) recipe[k] = Number($<HTMLInputElement>(`f-${k}`).value);
  for (const k of FORMS) recipe.form[k] = Number($<HTMLInputElement>(`f-${k}`).value);
  recipe.form.stretch = [0, 1, 2].map((i) => Number($<HTMLInputElement>(`f-s${i}`).value)) as [number, number, number];
}

function seen() {
  body?.show(showing);
  for (const v of ['whole', 'shell', 'tissue']) $(`v-${v}`).setAttribute('aria-pressed', String(v === showing));
}

async function grow() {
  const mine = ++growing;
  $('note').textContent = 'growing…';
  const t0 = performance.now();
  const next = await growBody(structuredClone(recipe), true);
  if (mine !== growing) { next.dispose(); return; }
  if (body) { stage.remove(body); body.dispose(); }
  body = next;
  body.tissue!.pressure = Number($<HTMLInputElement>('pressure').value);
  stage.add(body);
  seen();
  stage.fit();
  const c = body.shell.counts, m = body.shell.ms;
  $('note').textContent =
    `${c.cells} cells · ${c.ribs} ribs · ${(c.faces / 1000).toFixed(0)}k faces · ` +
    `shell ${(m.network + m.field + m.skin + m.shade).toFixed(0)} ms aside · whole ${(performance.now() - t0).toFixed(0)} ms`;
}

$('study').addEventListener('change', (e) => {
  recipe = structuredClone(STUDIES[(e.target as HTMLSelectElement).value]);
  show();
  grow();
});
$('grow').addEventListener('click', () => { read(); grow(); });
$('next').addEventListener('click', () => {
  read();
  recipe.seed += 1;
  show();
  grow();
});
$('turn').addEventListener('click', () => (stage.controls.autoRotate = !stage.controls.autoRotate));
for (const v of ['whole', 'shell', 'tissue'] as const) $(`v-${v}`).addEventListener('click', () => { showing = v; seen(); });
$('press').addEventListener('click', () => body?.tissue?.press(1));
$('pressure').addEventListener('input', (e) => { if (body?.tissue) body.tissue.pressure = Number((e.target as HTMLInputElement).value); });

const asked = new URLSearchParams(location.search);
const study = asked.get('study');
if (study && STUDIES[study]) recipe = structuredClone(STUDIES[study]);
$<HTMLSelectElement>('study').value = study && STUDIES[study] ? study : 'folds';
if (asked.has('seed')) recipe.seed = Number(asked.get('seed'));
if (asked.has('res')) recipe.res = Number(asked.get('res'));
if (asked.has('still')) { stage.controls.autoRotate = false; $<HTMLInputElement>('alone').checked = false; }
const view = asked.get('view');
if (view === 'shell' || view === 'tissue') showing = view;

show();
grow();

// left alone, it is pressed now and then, as rain would press it
let since = 4;
stage.each((dt) => {
  if (!$<HTMLInputElement>('alone').checked || stage.calm) return;
  if ((since += dt) > 9) { since = 0; body?.tissue?.press(0.9 + Math.random() * 0.5); }
});

Object.assign(window, { __bench: { stage, get body() { return body; }, get recipe() { return recipe; }, grow } });
