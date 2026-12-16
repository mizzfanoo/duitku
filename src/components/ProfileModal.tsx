import { useEffect, useRef, useState } from 'react';
import { Language, UserProfileData } from '../types/expense';
import { compressImageToDataUrl } from '../utils/imageCompress';
import { getT } from '../i18n/translations';

interface ProfileModalProps {
  lang: Language;
  open: boolean;
  profile: UserProfileData;
  isCloudSynced: boolean;
  onSave: (updated: UserProfileData) => Promise<void> | void;
  onClose: () => void;
}

export function ProfileModal({
  lang,
  open,
  profile,
  isCloudSynced,
  onSave,
  onClose,
}: ProfileModalProps) {
  const t = getT(lang);
  const [name, setName] = useState(profile.displayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setName(profile.displayName);
      setAvatarUrl(profile.avatarUrl);
      setErrorMsg('');
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedName = name.trim() || t.defaultUserName;
  const initial = trimmedName.charAt(0).toUpperCase();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxDim: 320,
        maxChars: 170000,
        squareCrop: true,
      });
      if (compressed.length > 180000) {
        setErrorMsg(t.errImageTooLarge);
        return;
      }
      setAvatarUrl(compressed);
      setErrorMsg('');
    } catch {
      setErrorMsg(t.errImageProcess);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg(t.errEmptyName);
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      await onSave({
        displayName: cleanName.slice(0, 100),
        avatarUrl,
      });
      onClose();
    } catch {
      setErrorMsg(t.errSaveProfile);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.editProfile}
    >
      <div
        className="w-full max-w-md bg-surface-container border border-outline-variant rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
          <div>
            <h2 className="font-display text-base font-semibold text-on-surface">
              {t.editProfile}
            </h2>
            <p className="text-xs text-on-surface-variant">
              {isCloudSynced ? t.savedToCloud : t.savedToBrowser}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/70">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label={t.changePhoto}
              className="relative w-16 h-16 rounded-full bg-primary-container/20 border-2 border-primary/50 flex items-center justify-center overflow-hidden shrink-0 group"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={trimmedName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-bold text-primary">
                  {initial}
                </span>
              )}
              <span className="absolute inset-0 bg-surface-container-lowest/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="material-symbols-outlined text-white text-lg">
                  photo_camera
                </span>
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-display text-base font-semibold text-on-surface truncate">
                {trimmedName}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-surface-container-high border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-bright transition-colors inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">photo_camera</span>
                  <span>{t.changePhoto}</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(null)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-on-surface-variant hover:text-error transition-colors"
                  >
                    {t.removePhoto}
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="profile-name-input"
              className="block text-xs font-semibold text-on-surface-variant"
            >
              {t.displayName}
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 pointer-events-none">
                person
              </span>
              <input
                id="profile-name-input"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={t.enterNamePlaceholder}
                className="w-full min-h-[44px] bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none transition-colors"
              />
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-error">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
            >
              {saving ? t.saving : t.saveProfile}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
