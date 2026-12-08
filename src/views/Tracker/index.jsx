import React from 'react';
import PageHeader from '../../components/PageHeader';
import TrackerImport from './TrackerImport';
import TrackerChecklist from './TrackerChecklist';
import { useTracker } from '../../hooks/useTracker';

export default function Tracker() {
  const { items, importItems, toggleItem, updateItem, deleteItem, addItem, clearAll } = useTracker();

  return (
    <>
      <PageHeader title="Tracker" />
      <TrackerImport items={items} onImport={importItems} onClear={clearAll} />
      <TrackerChecklist
        items={items}
        onToggle={toggleItem}
        onUpdate={updateItem}
        onDelete={deleteItem}
        onAdd={addItem}
      />
    </>
  );
}
