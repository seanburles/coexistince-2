// The bench: one body on the stage, with every number of its recipe to hand.

import * as THREE from 'three';
import { STUDIES, type Recipe } from '../body/shell';
import { createStage, growBody, type Body, type Inner, type Look, type Part } from '../stage/stage';
import { FINISHES, type FinishName } from '../body/bone';
import type { SkinName } from '../body/skin';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = createStage($<HTMLCanvasElement>('bench'));

let body: Body | null = null;
let showing: Part = 'whole';
let recipe: Recipe = structuredClone(STUDIES.folds);
let growing = 0;
// (the kind of inner body it is grown with, and what else it is given to look like: chambers and nothing, unless a picture asks)
let within: Inner | true = true, given: Look = {};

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
  const next = await growBody(structuredClone(recipe), within, { ...given, bone: $<HTMLSelectElement>('finish').value as FinishName, skin: given.skin ?? (within === true ? ($<HTMLSelectElement>('skin').value as SkinName) : undefined) });
  if (mine !== growing) { next.dispose(); return; }
  if (body) { stage.remove(body); body.dispose(); }
  body = next;
  if (body.tissue) body.tissue.pressure = Number($<HTMLInputElement>('pressure').value);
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
const finish = asked.get('bone');
if (finish && finish in FINISHES) $<HTMLSelectElement>('finish').value = finish;
$('finish').addEventListener('change', () => grow());
if (asked.get('skin')) $<HTMLSelectElement>('skin').value = asked.get('skin')!;
$('skin').addEventListener('change', () => grow());
for (const mode of ['room', 'black', 'xray'] as const) $(`l-${mode}`).addEventListener('click', () => {
  stage.light(mode);
  for (const m of ['room', 'black', 'xray']) $(`l-${m}`).setAttribute('aria-pressed', String(m === mode));
});
if (asked.get('light') === 'black' || asked.get('light') === 'xray') $(`l-${asked.get('light')}`).click();
const view = asked.get('view');
if (view === 'shell' || view === 'tissue') showing = view;

// (for judging every finish at once: grow each in turn and lay the pictures out in one sheet)
(window as unknown as { __sheet: (names?: string[], of?: string, cols?: number, zoom?: number) => Promise<void> }).__sheet = async (names = Object.keys(FINISHES), of = 'finish', cols = 4, zoom = 3.3) => {
  stage.controls.autoRotate = false;
  document.getElementById('sheet')?.remove();
  const sheet = document.createElement('div');
  sheet.id = 'sheet';
  sheet.style.cssText = `position:fixed;inset:0;z-index:9;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;overflow:auto`;
  for (const name of names) {
    $<HTMLSelectElement>(of).value = name;
    await grow();
    await new Promise((r) => setTimeout(r, 400));
    const img = new Image();
    img.src = stage.still();
    img.style.cssText = `width:${zoom * 100}%;max-width:none;display:block;margin-left:${-(zoom - 1) * 33}%;margin-top:${-(zoom - 1) * 12}%`;
    const cell = document.createElement('div');
    cell.style.cssText = `position:relative;overflow:hidden;height:${Math.floor(innerHeight / Math.ceil(names.length / cols)) - 2}px`;
    const tag = document.createElement('span');
    tag.textContent = name;
    tag.style.cssText = 'position:absolute;left:6px;top:4px;color:#fff';
    cell.append(img, tag);
    sheet.append(cell);
  }
  document.body.append(sheet);
};

// (for judging shapes: grow each study asked for, look at it from where it is asked, and lay the pictures out in one
// sheet. Gives back, for each, how many pieces its bone is in: one, if it could be printed)
type Shot = { study: string; set?: Partial<Recipe>; form?: Partial<Recipe['form']>; part?: typeof showing; zoom?: number; turn?: number; tilt?: number; tag?: string; light?: 'black' | 'xray'; finish?: string; skin?: string; inner?: Inner; look?: Look; wait?: number;
  /** a body of chambers as a page has it: how hard it is pressed from inside (0 to 1), a load pressed into it, and how far it stands out by a reading it answers to (-1 to 1). `settle` is how long it is given to come to that, in thousandths of a second */
  pressure?: number; press?: number; swell?: number; settle?: number };
(window as unknown as { __shots: (jobs: Shot[], cols?: number) => Promise<string[]> }).__shots = async (jobs, cols = 4) => {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  stage.controls.autoRotate = false;
  document.getElementById('sheet')?.remove();
  const sheet = document.createElement('div');
  sheet.id = 'sheet';
  sheet.style.cssText = `position:fixed;inset:0;z-index:9;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;overflow:hidden`;
  const rows = Math.ceil(jobs.length / cols), out: string[] = [];
  let last = '';
  for (const j of jobs) {
    const key = JSON.stringify([j.study, j.set, j.form, j.skin, j.finish, j.inner, j.look]);
    if (key !== last) {
      last = key;
      if (j.finish) $<HTMLSelectElement>('finish').value = j.finish;
      if (j.skin) $<HTMLSelectElement>('skin').value = j.skin;
      $<HTMLSelectElement>('study').value = j.study;
      within = j.inner ?? true; given = j.look ?? {};
      recipe = structuredClone(STUDIES[j.study]);
      Object.assign(recipe, j.set ?? {});
      Object.assign(recipe.form, j.form ?? {});
      show();
      await grow();
      await wait(300 + (j.wait ?? 0));
    }
    if (!body) continue;
    body.show(j.part ?? 'shell');
    if (body.tissue && j.pressure !== undefined) body.tissue.pressure = j.pressure;
    if (j.swell !== undefined) body.swell = j.swell;
    if (body.tissue && j.press) body.tissue.press(j.press);
    if (j.settle) await wait(j.settle);
    const a = j.turn ?? 0.6, t = j.tilt ?? 0.3;
    stage.face(new THREE.Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), 1 / (j.zoom ?? 1));
    if (j.light) { stage.light(j.light); await wait(2600); }
    // (the first picture after the last sheet is taken away would be of nothing: the room has not been drawn again yet)
    await wait(out.length ? 350 : 1500);
    const img = new Image();
    img.src = stage.still();
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    const cell = document.createElement('div');
    cell.style.cssText = `position:relative;overflow:hidden;height:${Math.floor(innerHeight / rows) - 2}px`;
    const tag = document.createElement('span');
    tag.textContent = j.tag ?? j.study;
    tag.style.cssText = 'position:absolute;left:6px;top:4px;color:#fff';
    cell.append(img, tag);
    sheet.append(cell);
    const g = body.shell.geometry, idx = g.index!.array, n = g.attributes.position.count, par = new Int32Array(n).map((_, i) => i);
    const find = (x: number) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let i = 0; i < idx.length; i += 3) { const r = find(idx[i]); par[find(idx[i + 1])] = r; par[find(idx[i + 2])] = r; }
    const size = new Map<number, number>();
    for (let i = 0; i < n; i++) { const r = find(i); size.set(r, (size.get(r) ?? 0) + 1); }
    out.push(`${j.tag ?? j.study}: ${$('note').textContent} · pieces ${[...size.values()].sort((x, y) => y - x).slice(0, 4).join('/')}`);
    if (j.light) { stage.light('room'); await wait(2600); }
  }
  document.body.append(sheet);
  return out;
};

show();
grow();

// left alone, it is pressed now and then, as rain would press it
let since = 4;
stage.each((dt) => {
  if (!$<HTMLInputElement>('alone').checked || stage.calm) return;
  if ((since += dt) > 9) { since = 0; body?.tissue?.press(0.9 + Math.random() * 0.5); }
});

Object.assign(window, { __bench: { stage, get body() { return body; }, get recipe() { return recipe; }, grow } });
