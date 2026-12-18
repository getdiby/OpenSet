import {useEffect, useRef, useState} from 'react';
import {useHistory} from '@docusaurus/router';
import {LuArrowUpRight, LuFileText, LuHash, LuSearch, LuX} from 'react-icons/lu';
import type {SearchEntry} from '../../../search';
import styles from './styles.module.css';

function findMatches(entries: SearchEntry[], query: string) {
  const search = query.trim().toLowerCase();
  if (!search) return entries.filter(entry => !entry.section);

  const terms = search.split(/\s+/);
  const hits = entries.flatMap(entry => {
    const title = entry.title.toLowerCase();
    const label = entry.section.toLowerCase() || title;
    const body = entry.content.toLowerCase();
    const text = label + ' ' + title + ' ' + body;
    if (!terms.every(term => text.includes(term))) return [];
    // Field names and validator codes are defined in the first column of tables.
    const rank = [
      label === search,
      body.includes(`| ${search} |`),
      label.startsWith(search),
      label.includes(search),
      text.includes(search),
      true,
    ].indexOf(true);
    return [{entry, rank}];
  });
  return hits.sort((a, b) => a.rank - b.rank).map(hit => hit.entry);
}

export default function SearchBar() {
  const history = useHistory();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchEntry[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [modifier, setModifier] = useState('⌘');
  const results = findMatches(entries ?? [], query);

  function openSearch() {
    setQuery('');
    setActive(0);
    dialog.current?.showModal();
    input.current?.focus();
    if (!entries) {
      setFailed(false);
      import('@generated/openset-search/default/index.json')
        .then(module => setEntries(module.default))
        .catch(() => setFailed(true));
    }
  }

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setModifier('Ctrl');
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else openSearch();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entries]);

  useEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block: 'nearest'});
  }, [active, query, entries]);

  function visit(entry: SearchEntry) {
    dialog.current?.close();
    if (entry.href.startsWith('https://')) window.location.assign(entry.href);
    else history.push(entry.href);
  }

  return (
    <>
      <button type="button" className={styles.trigger} onClick={openSearch}
        aria-label="Search docs" aria-haspopup="dialog" aria-keyshortcuts="Meta+k Control+k">
        <LuSearch aria-hidden />
        <span>Search docs</span>
        <kbd>{modifier} K</kbd>
      </button>
      <dialog className={styles.dialog} ref={dialog} aria-label="Search docs"
        onClick={e => {if (e.target === e.currentTarget) e.currentTarget.close();}}>
        <div className={styles.field}>
          <LuSearch aria-hidden />
          <input ref={input} role="combobox" aria-controls="search-results"
            aria-expanded="true" aria-autocomplete="list" aria-label="Search docs"
            aria-activedescendant={results[active] ? 'result-' + active : undefined}
            placeholder="Search the documentation…" value={query}
            onChange={event => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={event => {
              if (!results.length) return;
              if (event.key === 'Enter') visit(results[active]);
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const delta = event.key === 'ArrowDown' ? 1 : -1;
                setActive((active + delta + results.length) % results.length);
              }
            }}
          />
          <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}>
            <LuX aria-hidden />
          </button>
        </div>
        <div className={styles.results} id="search-results" role="listbox" aria-label="Search results">
          {results.map((entry, index) => (
            <div key={entry.href} id={'result-' + index} role="option"
              aria-selected={active === index} onClick={() => visit(entry)}>
              {entry.section ? <LuHash aria-hidden /> : <LuFileText aria-hidden />}
              <span>{entry.section || entry.title}</span>
              {entry.href.startsWith('https://') && <LuArrowUpRight aria-label="External site" />}
              {entry.section && <small>{entry.title}</small>}
            </div>
          ))}
        </div>
        {!results.length && (
          <p role="status">{failed ? 'Could not load search. Reopen to retry.' :
            entries ? 'No matching pages or sections.' : 'Loading docs…'}</p>
        )}
      </dialog>
    </>
  );
}
