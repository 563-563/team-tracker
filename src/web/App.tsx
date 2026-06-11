import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { Bootstrap } from '../shared/types';
import Login from './views/Login';
import Board from './views/Board';
import ClientView from './views/ClientView';
import Research from './views/Research';
import MeetingMode from './views/MeetingMode';
import Timeline from './views/Timeline';
import Archive from './views/Archive';

export default function App() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [route, setRoute] = useState(location.hash || '#/');

  const refresh = useCallback(async () => {
    try {
      setData(await api<Bootstrap>('/api/bootstrap'));
      setNeedsLogin(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setNeedsLogin(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onHash = () => setRoute(location.hash || '#/');
    const onFocus = () => refresh();
    window.addEventListener('hashchange', onHash);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  if (needsLogin) return <Login onDone={refresh} />;
  if (!data) return <div className="loading">Loading…</div>;

  const tab = (hash: string, label: string, match?: (r: string) => boolean) => {
    const active = match ? match(route) : route === hash || (hash === '#/' && route === '#');
    return (
      <a href={hash} className={active ? 'tab active' : 'tab'}>
        {label}
      </a>
    );
  };

  const view = route.startsWith('#/meetings') ? (
    <Archive data={data} />
  ) : route.startsWith('#/meeting') ? (
    <MeetingMode data={data} refresh={refresh} />
  ) : route.startsWith('#/timeline') ? (
    <Timeline data={data} refresh={refresh} />
  ) : route.startsWith('#/research') ? (
    <Research data={data} refresh={refresh} />
  ) : route.startsWith('#/clients') ? (
    <ClientView data={data} refresh={refresh} route={route} />
  ) : (
    <Board data={data} refresh={refresh} />
  );

  return (
    <div className="app">
      <nav className="topnav">
        <span className="brand">Team Tracker</span>
        {tab('#/', 'Board', (r) => r === '#/' || r === '#' || r === '')}
        {tab('#/clients', 'Clients', (r) => r.startsWith('#/clients'))}
        {tab('#/research', 'Research', (r) => r.startsWith('#/research'))}
        {tab('#/meeting', 'Meeting mode', (r) => r.startsWith('#/meeting') && !r.startsWith('#/meetings'))}
        {tab('#/timeline', 'Timeline', (r) => r.startsWith('#/timeline'))}
        {tab('#/meetings', 'Archive', (r) => r.startsWith('#/meetings'))}
        <span className="spacer" />
        <span className="me">
          <span className="avatar" style={{ background: data.me.color }}>
            {data.me.name[0]?.toUpperCase()}
          </span>
          {data.me.name}
        </span>
      </nav>
      {view}
    </div>
  );
}
