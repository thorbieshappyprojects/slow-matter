import { Capacitor } from '@capacitor/core';
import { useState } from 'react';
import { gameInfo } from '../game/gameInfo';
import { activeGame } from '../game/gameSlot';
import { useGame } from '../game/hooks';
import { t } from '../i18n';

export function SaveExport() {
  const { store } = useGame();
  const [status, setStatus] = useState('');
  async function save() {
    if (status === 'busy') return;
    setStatus('busy');
    try {
      const data = store.exportSave();
      const name = `slow-matter-g${activeGame()}-${String(Date.now())}.json`;
      if (Capacitor.isNativePlatform()) {
        const result = await gameInfo.exportSave({ name, data });
        setStatus(result.saved ? 'saved' : '');
      } else {
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        link.href = url;
        link.download = name;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60000);
        setStatus('download');
      }
    } catch {
      setStatus('failed');
    }
  }
  return (
    <div>
      <p className="hint">{t('saveExport.hint')}</p>
      <button type="button" disabled={status === 'busy'} onClick={() => void save()}>
        {t('saveExport.action')}
      </button>
      <p role="status" className={status === 'failed' ? 'warning' : 'hint'}>
        {status && t(`saveExport.${status}`)}
      </p>
    </div>
  );
}
