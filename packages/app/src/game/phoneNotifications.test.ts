import { afterEach, expect, it, vi } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { encodeSave, newGame } from '@slow-matter/core';
import { GameStore } from './gameStore';
import { MemoryStorage, StorageSaveStore } from './saveStore';
import { renameGame, saveKeyOf } from './games';
import { alertPreferenceUnsaved, alertState, disableAlerts, retryAlertPreference } from './alerts';
import { startPhoneNotifications } from './phoneNotifications';

const phone = vi.hoisted(() => ({
  checkPermissions: vi.fn().mockResolvedValue({ display: 'granted' }),
  getPending: vi.fn().mockResolvedValue({ notifications: [{ id: 7 }] }),
  cancel: vi.fn().mockResolvedValue(undefined),
  schedule: vi
    .fn<(options: { notifications: { title: string }[] }) => Promise<void>>()
    .mockResolvedValue(undefined),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: phone }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('replaces stale game names and cancels native reminders even if the device cannot save an opt-out', async () => {
  const localStorage = new MemoryStorage();
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', { localStorage });
  localStorage.setItem('slow-matter.alerts', 'on');
  const content = loadContent();
  const game = new GameStore(content, new StorageSaveStore(localStorage), Date.now, () => 1);
  const state = newGame(3, content);
  localStorage.setItem(
    saveKeyOf('2'),
    encodeSave({ format: 'slow-matter-save', state, wall: { anchor: Date.now() } }),
  );
  renameGame('2', 'Old name');
  await startPhoneNotifications(game, content);
  const titles = () =>
    phone.schedule.mock.calls.at(-1)?.[0].notifications.map((n) => n.title) ?? [];
  const hasName = (name: string) => titles().some((title) => title.startsWith(name));
  renameGame('2', 'New name');
  await vi.waitFor(() => {
    expect(hasName('New name')).toBe(true);
  });
  renameGame('2', 'Another name');
  await vi.waitFor(() => {
    expect(hasName('Another name')).toBe(true);
  });
  expect(hasName('New name')).toBe(false);

  const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new Error('Storage full');
  });
  phone.cancel.mockClear();
  phone.schedule.mockClear();
  disableAlerts();
  expect(alertState()).toBe('off');
  expect(localStorage.getItem('slow-matter.alerts')).toBe('on');
  expect(alertPreferenceUnsaved()).toBe(true);
  await vi.waitFor(() => {
    expect(phone.cancel).toHaveBeenCalledWith({ notifications: [{ id: 7 }] });
  });
  expect(phone.schedule).not.toHaveBeenCalled();
  write.mockRestore();
  retryAlertPreference();
  expect(alertPreferenceUnsaved()).toBe(false);
  expect(localStorage.getItem('slow-matter.alerts')).toBe('off');
  expect(alertState()).toBe('off');
});
