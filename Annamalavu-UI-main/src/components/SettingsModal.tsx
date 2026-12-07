import { Download, Moon, RotateCcw, Sun, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  AccentScheme,
  DefaultBowlUnitPref,
  DefaultFlatSizePref,
  ThemeMode,
  UserPreferences,
  WeightUnitPref,
} from '../types/nutrition';

interface SettingsModalProps {
  isOpen: boolean;
  preferences: UserPreferences;
  lastSavedAt?: string;
  onClose: () => void;
  onUpdatePreferences: (nextPrefs: Partial<UserPreferences>) => void;
  onExportBackup?: () => string;
  onImportBackup?: (jsonText: string) => boolean;
  onResetAllData?: () => void;
}

const ACCENT_OPTIONS: {
  id: AccentScheme;
  label: string;
  swatch: string;
}[] = [
  { id: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { id: 'ocean', label: 'Ocean Blue', swatch: '#0EA5E9' },
  { id: 'amber', label: 'Warm Amber', swatch: '#F59E0B' },
  { id: 'violet', label: 'Violet', swatch: '#8B5CF6' },
];

export function SettingsModal({
  isOpen,
  preferences,
  lastSavedAt,
  onClose,
  onUpdatePreferences,
  onExportBackup,
  onImportBackup,
  onResetAllData,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState<string>(preferences.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(preferences.name);
      setConfirmReset(false);
      setBackupNotice(null);
    }
  }, [isOpen, preferences.name]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleThemeSwitch = (theme: ThemeMode) => {
    onUpdatePreferences({ theme });
  };

  const handleAccentSwitch = (accent: AccentScheme) => {
    onUpdatePreferences({ accent });
  };

  const handleExport = () => {
    if (!onExportBackup) return;
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `annam-alavu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Backup JSON exported');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackup) return;
    try {
      const text = await file.text();
      const ok = onImportBackup(text);
      setBackupNotice(
        ok ? 'Backup restored & saved locally' : 'Invalid backup JSON file'
      );
    } catch {
      setBackupNotice('Could not read backup file');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePreferences({ name: nameInput.trim() });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pt-3 pb-2 sm:pt-5">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Annam Alavu · General preferences, default units &amp; appearance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* General Settings */}
            <div className="space-y-4">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                General Settings
              </p>

              <div>
                <label
                  htmlFor="user-display-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  User Name (for greetings)
                </label>
                <input
                  id="user-display-name"
                  type="text"
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onBlur={() => {
                    const trimmed = nameInput.trim();
                    if (trimmed !== preferences.name) {
                      onUpdatePreferences({ name: trimmed });
                    }
                  }}
                  placeholder="e.g. Aarav or Priya"
                  className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {/* Default Portion Units */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Default Curry / Rice Unit
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'katori', label: 'Katori (150ml)' },
                      { id: 'large_bowl', label: 'Bowl (250ml)' },
                      { id: 'grams', label: 'Grams' },
                    ] as { id: DefaultBowlUnitPref; label: string }[]
                  ).map((opt) => {
                    const active = preferences.defaultBowlUnit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdatePreferences({ defaultBowlUnit: opt.id })
                        }
                        className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Default Roti / Dosa Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'small', label: 'Small' },
                      { id: 'medium', label: 'Medium' },
                      { id: 'large', label: 'Large' },
                    ] as { id: DefaultFlatSizePref; label: string }[]
                  ).map((opt) => {
                    const active = preferences.defaultFlatSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdatePreferences({ defaultFlatSize: opt.id })
                        }
                        className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Unit & Display Toggles */}
              <div className="space-y-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Weight Display Unit
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-400">
                      Summary display in kg or lbs
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl bg-white p-1 shadow-xs dark:bg-slate-900">
                    {(['kg', 'lbs'] as WeightUnitPref[]).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => onUpdatePreferences({ weightUnit: unit })}
                        className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold uppercase transition-colors ${
                          preferences.weightUnit === unit
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Show Mindful Tip Banner
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-400">
                      Show or hide mindful eating tips on Dashboard
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.showMindfulTips}
                    onClick={() =>
                      onUpdatePreferences({
                        showMindfulTips: !preferences.showMindfulTips,
                      })
                    }
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                      preferences.showMindfulTips
                        ? 'bg-[var(--accent-600)]'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        preferences.showMindfulTips
                          ? 'translate-x-6'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Show Meal Macro Details
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-400">
                      Display P/C/F grams inline on meal rows
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.showMealMacroDetails}
                    onClick={() =>
                      onUpdatePreferences({
                        showMealMacroDetails: !preferences.showMealMacroDetails,
                      })
                    }
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                      preferences.showMealMacroDetails
                        ? 'bg-[var(--accent-600)]'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        preferences.showMealMacroDetails
                          ? 'translate-x-6'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Theme & Appearance */}
            <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Theme &amp; Appearance
              </p>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Theme Mode
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Updates immediately across the app
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch('light')}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      preferences.theme === 'light'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch('dark')}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      preferences.theme === 'dark'
                        ? 'bg-slate-900 text-slate-100 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Color Scheme / Accent
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {ACCENT_OPTIONS.map((opt) => {
                    const active = preferences.accent === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAccentSwitch(opt.id)}
                        className={`flex min-h-[46px] items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Offline Storage & Backup */}
            {(onExportBackup || onImportBackup || onResetAllData) && (
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Offline Storage &amp; Backup
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      Meals, totals, goals &amp; settings auto-save locally
                      {lastSavedAt
                        ? ` · Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={handleExport}
                      className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export JSON</span>
                    </button>
                  )}

                  {onImportBackup && (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Restore JSON</span>
                      </button>
                    </>
                  )}
                </div>

                {onResetAllData && (
                  <div className="rounded-2xl border border-rose-200/70 bg-rose-50/40 p-3 dark:border-rose-500/20 dark:bg-rose-500/5">
                    {!confirmReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-500/15"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset All Data</span>
                      </button>
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                          Clear all logged meals, workouts, goals, and saved preferences from localStorage and IndexedDB?
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onResetAllData();
                              setConfirmReset(false);
                              setBackupNotice('All localStorage & IndexedDB data cleared');
                            }}
                            className="flex min-h-[38px] items-center justify-center rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            Confirm Reset
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {backupNotice && (
                  <p className="text-xs font-medium text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]">
                    {backupNotice}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="flex h-12 flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Close
            </button>
            <button
              type="submit"
              className="flex h-12 flex-[2] items-center justify-center rounded-2xl bg-[var(--accent-600)] px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-700)] active:scale-[0.99]"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
