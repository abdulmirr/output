import React from 'react';
import { createRoot } from 'react-dom/client';
import './globals.css';
import { WorkBlockWindow } from './windows/work-block';
import { AddTaskWindow } from './windows/add-task';
import { PreferencesWindow } from './windows/preferences';

type Kind = 'work-block' | 'add-task' | 'preferences';

function getKind(): Kind {
  const url = new URL(window.location.href);
  const k = (url.searchParams.get('window') || 'work-block') as Kind;
  return k;
}

const kind = getKind();

const Component = (() => {
  switch (kind) {
    case 'work-block': return WorkBlockWindow;
    case 'add-task': return AddTaskWindow;
    case 'preferences': return PreferencesWindow;
  }
})();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Component />
  </React.StrictMode>
);
