import { isViewAnomaly } from './view.js';

const CATEGORY_LABELS = { subtle: '微細な変化', paranormal: '心霊現象', spatial: '空間の異常' };

export function createCatalog(section, anomalies, { onPreview, onLook, onZoom, onExpand }) {
  const entries = section.querySelector('#catalog-entries');
  const noResults = section.querySelector('#catalog-no-results');
  const empty = section.querySelector('#catalog-empty');
  const detail = section.querySelector('#catalog-detail');
  const normal = section.querySelector('[data-preview="normal"]');
  const anomalous = section.querySelector('[data-preview="anomaly"]');
  const replay = section.querySelector('[data-preview="replay"]');
  const zoomButton = section.querySelector('[data-catalog-zoom]');
  const expandButton = section.querySelector('[data-catalog-view]');
  const list = section.querySelector('#catalog-list');
  const description = section.querySelector('#catalog-description');
  const filters = [...section.querySelectorAll('[data-catalog-filter]')];
  const byId = new Map(anomalies.map(anomaly => [anomaly.id, anomaly]));
  const buttons = new Map();
  let known = new Set();
  let filter = 'all';
  let zoomed = false;
  let expanded = false;
  let selected = null;

  function preview(compareNormal, restart = false) {
    if (!restart && normal.getAttribute('aria-pressed') === String(compareNormal)) return;
    normal.setAttribute('aria-pressed', String(compareNormal));
    anomalous.setAttribute('aria-pressed', String(!compareNormal));
    const canReplay = selected?.update || (selected?.gaze && !selected.lookDirection);
    replay.hidden = compareNormal || !canReplay;
    onPreview(compareNormal ? null : selected, restart);
  }

  function select(anomaly) {
    selected = anomaly;
    empty.hidden = Boolean(selected);
    detail.hidden = !selected;
    for (const [id, button] of buttons) {
      if (!button.disabled) button.setAttribute('aria-pressed', String(id === selected?.id));
    }
    if (selected) {
      const { name, category, description, hardOnly } = selected;
      section.querySelector('#catalog-category').textContent = [
        CATEGORY_LABELS[category], hardOnly && 'ハード限定', isViewAnomaly(selected) && '視点で変化',
      ].filter(Boolean).join(' · ');
      section.querySelector('#catalog-name').textContent = name;
      section.querySelector('#catalog-description').textContent = description;
    }
    onLook(selected?.lookDirection ?? 'front');
    preview(!selected, true);
  }

  function card(anomaly, discovered) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-card';
    button.disabled = !discovered;
    if (discovered) button.setAttribute('aria-pressed', String(anomaly.id === selected?.id));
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

  function listEntries() {
    const visible = filter === 'all' ? anomalies : anomalies.filter(anomaly =>
      known.has(anomaly.id) && (filter !== 'view' || isViewAnomaly(anomaly)),
    );
    buttons.clear();
    entries.replaceChildren(...visible.map(anomaly => card(anomaly, known.has(anomaly.id))));
    entries.hidden = visible.length === 0;
    noResults.hidden = visible.length > 0;
    noResults.textContent = filter === 'view'
      ? '視点で変化する異変はまだ発見していません。'
      : '発見した異変はまだありません。';
    entries.scrollTop = 0;
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.catalogFilter === filter));
    }
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      if (filter === button.dataset.catalogFilter) return;
      filter = button.dataset.catalogFilter;
      listEntries();
      if (!buttons.has(selected?.id)) {
        select(anomalies.find(({ id }) => buttons.has(id) && known.has(id)) ?? null);
      }
      buttons.get(selected?.id)?.scrollIntoView({ block: 'nearest' });
    });
  }

  normal.addEventListener('click', () => preview(true));
  anomalous.addEventListener('click', () => preview(false));
  replay.addEventListener('click', () => {
    if (selected?.gaze) onLook(selected.lookDirection ?? 'front');
    preview(false, true);
  });
  for (const button of section.querySelectorAll('[data-look]')) {
    button.addEventListener('click', () => onLook(button.dataset.look, true));
  }
  function zoom(enabled = !zoomed, anchor) {
    zoomed = enabled;
    zoomButton.setAttribute('aria-pressed', String(zoomed));
    onZoom(zoomed, anchor);
  }
  zoomButton.addEventListener('click', () => zoom());

  function expand(enabled) {
    if (expanded === enabled) return;
    expanded = enabled;
    section.classList.toggle('is-expanded', enabled);
    list.hidden = description.hidden = enabled;
    expandButton.textContent = enabled ? '一覧に戻る' : '3Dを広く表示';
    expandButton.setAttribute('aria-expanded', String(!enabled));
    onExpand(enabled);
  }
  expandButton.addEventListener('click', () => expand(!expanded));

  return {
    zoom,
    dismissExpanded() {
      if (!expanded) return false;
      expand(false);
      expandButton.focus({ preventScroll: true });
      return true;
    },
    open(discoveries) {
      expand(false);
      zoom(false);
      known = new Set(discoveries);
      const unlocked = anomalies.filter(({ id }) => known.has(id));
      const count = section.querySelector('#catalog-count');
      count.value = unlocked.length + ' / ' + anomalies.length;
      const progress = section.querySelector('#catalog-progress');
      progress.max = anomalies.length;
      progress.value = unlocked.length;

      listEntries();
      const last = discoveries.findLast(id => buttons.has(id));
      const initial = byId.get(last) ?? null;
      select(initial);
      if (initial) buttons.get(initial.id).scrollIntoView({ block: 'nearest' });
    },
  };
}
