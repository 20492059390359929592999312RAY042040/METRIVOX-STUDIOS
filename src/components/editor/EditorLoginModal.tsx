import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, X } from 'lucide-react';
import { useEditorAuth } from './EditorAuthContext';

interface EditorLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
}

export function EditorLoginModal({
  open,
  onClose,
  onSuccess,
  title = 'Studio Access',
}: EditorLoginModalProps) {
  const { configured, login, claim } = useEditorAuth();
  const [nameInput, setNameInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lockedOut, setLockedOut] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || lockedOut) return;
    setBusy(true);
    setFeedback(null);

    if (!configured) {
      const res = await claim(nameInput.trim(), passInput);
      setBusy(false);
      if (res.ok) {
        setNameInput('');
        setPassInput('');
        onSuccess();
      } else {
        setFeedback(res.message ?? 'Could not save editor credentials.');
      }
      return;
    }

    const res = await login(nameInput.trim(), passInput);
    setBusy(false);
    if (res.ok) {
      setNameInput('');
      setPassInput('');
      setAttemptsLeft(3);
      setFeedback(null);
      onSuccess();
      return;
    }
    setAttemptsLeft(res.attemptsLeft);
    setFeedback(res.message ?? 'Wrong name or password.');
    if (res.lockedOut || res.attemptsLeft <= 0) {
      setLockedOut(true);
      window.setTimeout(() => {
        setLockedOut(false);
        setFeedback(null);
        setNameInput('');
        setPassInput('');
        onClose();
      }, 2200);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#020817]/85 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="relative w-full max-w-md border border-line bg-[#06184c] p-7 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login"
              className="absolute top-4 right-4 cursor-pointer p-1 text-fg-muted hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex h-10 w-10 items-center justify-center border border-line bg-royal">
              <Lock className="h-4 w-4 text-white" aria-hidden="true" />
            </div>

            <h2 className="anton-display mt-4 text-3xl text-white">
              {configured ? title : 'FIRST-RUN EDITOR SETUP'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
              {configured
                ? `Enter your studio editor credentials. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`
                : 'No studio editor credentials are set yet. Choose your username and password once to lock and enable publishing (or configure STUDIO_EDITOR_USER and STUDIO_EDITOR_PASS in Secrets).'}
            </p>

            {lockedOut ? (
              <div className="mt-6 border-2 border-red-400 bg-[#020817] p-5 text-center">
                <p className="anton-display text-3xl text-red-300">Nice Try Bud, sorry!</p>
                <p className="mt-1 font-mono text-[11px] text-fg-subtle">
                  Taking you back…
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="editor-user"
                    className="block font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle"
                  >
                    Name
                  </label>
                  <input
                    id="editor-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="mt-1 h-11 w-full border border-line bg-[#030e2c] px-3 text-sm text-white focus:border-mv-cyan focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="editor-pass"
                    className="block font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle"
                  >
                    Password
                  </label>
                  <input
                    id="editor-pass"
                    type="password"
                    required
                    autoComplete={configured ? 'current-password' : 'new-password'}
                    value={passInput}
                    onChange={(e) => setPassInput(e.target.value)}
                    className="mt-1 h-11 w-full border border-line bg-[#030e2c] px-3 text-sm text-white focus:border-mv-cyan focus:outline-none"
                  />
                </div>

                {feedback ? (
                  <p className="border-l-2 border-amber-400 bg-[#030e2c] px-3 py-2 font-mono text-xs text-amber-200">
                    {feedback}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="h-11 w-full cursor-pointer bg-white font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan disabled:opacity-60"
                >
                  {busy
                    ? 'Checking…'
                    : configured
                      ? 'Enter Editor'
                      : 'Save & Unlock Editor'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
