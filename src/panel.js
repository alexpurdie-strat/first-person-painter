// The tuning panel. Plain HTML, so it never touches the paint.
export function createPanel(settings, sliders, { onChange, onClear, onFinish }) {
  const el = document.createElement('details'); el.id = 'panel'; el.open = innerWidth > 700;
  el.innerHTML = '<summary>Brush settings</summary><div class="rows"></div><p class="read"><span id="done">0% colored</span><span id="fps"></span></p><p id="todo"></p><div class="btns"><button id="clear">New page</button><button id="finish">Finish page</button></div><div class="btns"><button id="copy">Copy settings</button></div>';
  const rows = el.querySelector('.rows'), b = settings.brush;
  for (const [key, label, min, max, step] of sliders) {
    const l = document.createElement('label'), show = () => { l.querySelector('output').textContent = key === 'completion' || key === 'objectMinimum' ? `${Math.round(b[key] * 100)}%` : key === 'dryingTime' || key === 'nudgeAfter' ? `${b[key]} s` : b[key]; };
    l.innerHTML = `<span>${label}<output></output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${b[key]}">`;
    l.querySelector('input').addEventListener('input', (e) => { b[key] = +e.target.value; show(); onChange(); }); show(); rows.append(l);
  }
  el.querySelector('#clear').onclick = onClear; el.querySelector('#finish').onclick = onFinish;
  el.querySelector('#copy').onclick = async (e) => { const t = `brush: ${JSON.stringify(b, null, 2)},`; try { await navigator.clipboard.writeText(t); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Could not copy'; } setTimeout(() => { e.target.textContent = 'Copy settings'; }, 1400); };
  document.body.append(el);
  const done = el.querySelector('#done'), fps = el.querySelector('#fps');
  const todo = el.querySelector('#todo');
  return { todo(list) { const t = list.length ? `Still to color: ${list.slice(0, 3).map((o) => `${o.name} ${Math.round(o.share * 100)}%`).join(', ')}${list.length > 3 ? `, and ${list.length - 3} more` : ''}` : ''; if (todo.textContent !== t) todo.textContent = t; }, say(t) { done.textContent = t; }, report(c, f, note) { done.textContent = `${Math.round(c * 100)}% colored`; if (note) done.textContent = note; if (f) fps.textContent = `${f} fps`; } };
}
