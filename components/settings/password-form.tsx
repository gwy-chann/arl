'use client';

import { useState, useTransition, useRef } from 'react';
import { useToast } from '@/components/ui/toast-provider';
import { updatePasswordAction } from '@/lib/settings/settings-actions';

export function PasswordForm() {
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const renderEyeIcon = (visible: boolean) =>
    visible ? (
      <svg
        className="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ) : (
      <svg
        className="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Client-side validation: match and length check
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', undefined, 'danger');
      return;
    }

    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters', undefined, 'danger');
      return;
    }

    startTransition(async () => {
      const res = await updatePasswordAction({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      if (!res.success) {
        showToast(res.error || 'Failed to update password', undefined, 'danger');
        return;
      }

      // Reset fields on success
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      formRef.current?.reset();

      showToast('Password updated');
    });
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="bg-bg-surface border border-border rounded-xl shadow-xs overflow-hidden max-w-lg"
    >
      <div className="p-5 md:p-6 flex flex-col gap-4">
        {/* Current Password */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="p0" className="text-sm font-semibold text-text-primary">
            Current password
          </label>
          <div className="relative">
            <input
              id="p0"
              name="current_password"
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full bg-bg-input border border-border focus:border-border-focus text-text-primary pl-3 pr-10 py-2 rounded-md text-sm outline-hidden transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((prev) => !prev)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              aria-pressed={showCurrent}
              className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-text-muted hover:text-text-primary transition-colors cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-r-md"
            >
              {renderEyeIcon(showCurrent)}
            </button>
          </div>
        </div>

        {/* New Password */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="p1" className="text-sm font-semibold text-text-primary">
            New password
          </label>
          <div className="relative">
            <input
              id="p1"
              name="new_password"
              type={showNew ? 'text' : 'password'}
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              autoComplete="new-password"
              aria-describedby="p1-hint"
              className="w-full bg-bg-input border border-border focus:border-border-focus text-text-primary pl-3 pr-10 py-2 rounded-md text-sm outline-hidden transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              aria-pressed={showNew}
              className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-text-muted hover:text-text-primary transition-colors cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-r-md"
            >
              {renderEyeIcon(showNew)}
            </button>
          </div>
          <span id="p1-hint" className="text-xs text-text-muted">
            At least 8 characters.
          </span>
        </div>

        {/* Confirm New Password */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="p2" className="text-sm font-semibold text-text-primary">
            Confirm new password
          </label>
          <div className="relative">
            <input
              id="p2"
              name="confirm_password"
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="w-full bg-bg-input border border-border focus:border-border-focus text-text-primary pl-3 pr-10 py-2 rounded-md text-sm outline-hidden transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm new password' : 'Show confirm new password'}
              aria-pressed={showConfirm}
              className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-text-muted hover:text-text-primary transition-colors cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-r-md"
            >
              {renderEyeIcon(showConfirm)}
            </button>
          </div>
        </div>
      </div>

      {/* Form Footer */}
      <div className="bg-bg-muted border-t border-border px-5 py-3.5 flex justify-end gap-2.5">
        <button
          type="submit"
          disabled={isPending}
          className="bg-primary hover:bg-primary-hover text-text-light font-semibold px-4 py-2 text-sm rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
        >
          {isPending ? 'Updating...' : 'Update password'}
        </button>
      </div>
    </form>
  );
}
