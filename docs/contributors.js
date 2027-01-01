'use strict';
(() => {
  const endpoint = 'https://api.github.com/repos/khkreddy/chemistry-through-water/issues';
  const select = document.querySelector('#pickChapter');
  const chapters = new Map([...select.options].filter(o => o.value).map(o => [o.text.trim(), o.value]));
  const status = document.querySelector('#feedbackList');
  const list = document.querySelector('#people');
  const reload = document.querySelector('#reload');
  const optIn = /^-\s+\[[xX]\]\s+Show my GitHub username and chapter on the website contributor list for this note\.$/;
  let people = [];
  function section(body, label) {
    const parts = body.split('\n### ' + label + '\n');
    return parts.length === 2 ? parts[1].split('\n### ')[0].trim() : '';
  }
  function collect(rows, byUser, seen) {
    for (const issue of rows) {
      if (issue.pull_request || issue.user?.type !== 'User' || !Number.isSafeInteger(issue.number) ||
          !Number.isSafeInteger(issue.user.id) || seen.has(issue.number)) continue;
      seen.add(issue.number);
      if (['not_planned', 'duplicate'].includes(issue.state_reason) ||
          issue.labels?.some(l => ['spam','duplicate','invalid','no-credit'].includes(l.name?.toLowerCase()))) continue;
      const name = issue.user.login;
      if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(name) || typeof issue.body !== 'string') continue;
      const text = '\n' + issue.body.replace(/\r\n?/g, '\n').trim();
      const chapter = section(text, 'Chapter');
      const note = section(text, 'Your note');
      if (!chapters.has(chapter) || !note || note === '_No response_' ||
          !optIn.test(section(text, 'Website contributor list'))) continue;
      const permission = section(text, 'Public sharing and permission');
      if (!/^-\s+\[[xX]\]\s+I understand this issue is public\./m.test(permission) ||
          !/^-\s+\[[xX]\]\s+I have the right to share this note\./m.test(permission)) continue;
      if (!byUser.has(issue.user.id)) byUser.set(issue.user.id, {name, chapters:new Set()});
      byUser.get(issue.user.id).chapters.add(chapter);
    }
  }
  function link(url, label) {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = label;
    return a;
  }
  function render() {
    const items = document.createDocumentFragment();
    let count = 0;
    for (const person of people) {
      const titles = [...person.chapters].filter(k => !select.value || chapters.get(k) === select.value).sort();
      if (!titles.length) continue;
      const row = document.createElement('li');
      const topics = document.createElement('div');
      for (const k of titles) topics.append(link('index.html#chapter-' + chapters.get(k), k));
      row.append(link('https://github.com/' + person.name, '@' + person.name), topics);
      items.append(row);
      count++;
    }
    list.replaceChildren(items);
    status.textContent = count ? count + (count === 1 ? ' contributor' : ' contributors') +
      (select.value ? ' for this chapter.' : ' across the book.') :
      (select.value ? 'No contributors have opted in for this chapter yet.' :
                      'No contributors have opted in yet. You can join when you submit a teacher note.');
  }
  async function refresh() {
    reload.disabled = select.disabled = true;
    people = [];
    list.replaceChildren();
    status.textContent = 'Checking public teacher notes on GitHub…';
    const byUser = new Map();
    const seen = new Set();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      for (let page = 1; ; page++) {
        const url = endpoint + '?state=all&sort=created&direction=asc&per_page=100&page=' + page;
        const r = await fetch(url, {signal: controller.signal, credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer'});
        if (!r.ok) throw new Error('Issue index unavailable');
        const rows = await r.json();
        if (!Array.isArray(rows)) throw new Error('Bad issue index');
        collect(rows, byUser, seen);
        if (rows.length < 100) break;
      }
      people = [...byUser.values()].sort((a,b) => a.name.localeCompare(b.name,'en',{sensitivity:'base'}));
      render();
      select.disabled = false;
    } catch {
      status.replaceChildren('The contributor list could not load. Please try again later or ',
        link('https://github.com/khkreddy/chemistry-through-water/issues','view the public issues on GitHub ↗'), '.');
    } finally {
      clearTimeout(timeout);
      reload.disabled = false;
    }
  }
  select.addEventListener('change', render);
  reload.addEventListener('click', refresh);
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  refresh();
})();
