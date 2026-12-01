const CATEGORY_LABELS = { subtle: '微細な変化', paranormal: '心霊現象', spatial: '空間の異常' };

export function createCatalog(section, anomalies, { onPreview, onLook }) {
  const entries = section.querySelector('#catalog-entries');
  const empty = section.querySelector('#catalog-empty');
  const detail = section.querySelector('#catalog-detail');
  const normal = section.querySelector('[data-preview="normal"]');
  const anomalous = section.querySelector('[data-preview="anomaly"]');
  const replay = section.querySelector('[data-preview="replay"]');
  const buttons = new Map();
  let selected = null;

  function preview(compareNormal) {
    normal.setAttribute('aria-pressed', String(compareNormal));
    anomalous.setAttribute('aria-pressed', String(!compareNormal));
    replay.hidden = compareNormal || !(selected?.update || selected?.gaze);
    onPreview(compareNormal ? null : selected);
  }

  function select(anomaly) {
    selected = anomaly;
    empty.hidden = Boolean(selected);
    detail.hidden = !selected;
    for (const [id, button] of buttons) {
      if (!button.disabled) button.setAttribute('aria-pressed', String(id === selected?.id));
    }
    if (selected) {
      const { name, category, description, hardOnly, lookDirection } = selected;
      section.querySelector('#catalog-category').textContent = [
        CATEGORY_LABELS[category], hardOnly && 'ハード限定', (lookDirection || selected.gaze) && '視点で変化',
      ].filter(Boolean).join(' · ');
      section.querySelector('#catalog-name').textContent = name;
      section.querySelector('#catalog-description').textContent = description;
    }
    onLook(selected?.lookDirection ?? 'front');
    preview(!selected);
  }

  function card(anomaly, discovered) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-card';
    button.disabled = !discovered;
    const meta = document.createElement('span');
    meta.className = 'catalog-card-meta';
    meta.textContent = anomaly.id.toUpperCase();
    if (anomaly.hardOnly) {
      const tag = document.createElement('span');
      tag.className = 'catalog-hard';
      tag.textContent = 'ハード';
      meta.append(tag);
    }
    const name = document.createElement('span');
    name.className = 'catalog-card-name';
    name.textContent = discovered ? anomaly.name : '未発見';
    button.append(meta, name);
    if (discovered) button.addEventListener('click', () => select(anomaly));
    buttons.set(anomaly.id, button);
    item.append(button);
    return item;
  }

  normal.addEventListener('click', () => preview(true));
  anomalous.addEventListener('click', () => preview(false));
  replay.addEventListener('click', () => {
    if (selected?.gaze) onLook('front');
    preview(false);
  });
  for (const button of section.querySelectorAll('[data-look]')) {
    button.addEventListener('click', () => onLook(button.dataset.look));
  }

  return {
    open(discoveries) {
      const discovered = new Set(discoveries);
      const unlocked = anomalies.filter(({ id }) => discovered.has(id));
      const count = section.querySelector('#catalog-count');
      count.value = unlocked.length + ' / ' + anomalies.length;
      const progress = section.querySelector('#catalog-progress');
      progress.max = anomalies.length;
      progress.value = unlocked.length;

      buttons.clear();
      entries.replaceChildren(...anomalies.map(anomaly => card(anomaly, discovered.has(anomaly.id))));
      const last = discoveries.findLast(id => buttons.get(id)?.disabled === false);
      const initial = unlocked.find(entry => entry.id === last) ?? null;
      select(initial);
      if (initial) buttons.get(initial.id).scrollIntoView({ block: 'nearest' });
    },
  };
}
