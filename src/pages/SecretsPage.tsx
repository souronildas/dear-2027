import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Loader2, Lock, Send } from 'lucide-react';
import { createSecretMessage, fetchSecretMessageByCode } from '../services/sanctuaryApi.ts';
import { AntiqueBookSheet } from '../components/AntiqueBookSheet.tsx';
import {
  readLocalJson,
  removeLocalKey,
  STORAGE_KEYS,
  writeLocalJson,
} from '../utils/storage.ts';
import type { SecretMessageRecord } from '../types/index.ts';

interface LocalSecretSummary {
  accessCode: string;
  recipientName: string;
  isAnonymous: boolean;
  createdAt: string;
}

interface SecretDraft {
  senderName?: string;
  recipientName?: string;
  isAnonymous?: boolean;
  message?: string;
}

interface SecretsPageProps {
  codeParam: string | null;
  defaultName: string;
  onNavigate: (path: string) => void;
}

export function SecretsPage({ codeParam, defaultName, onNavigate }: SecretsPageProps) {
  const initialDraft = readLocalJson<SecretDraft>(STORAGE_KEYS.secretDraft, {});
  const [senderName, setSenderName] = useState(initialDraft.senderName || defaultName);
  const [recipientName, setRecipientName] = useState(initialDraft.recipientName || '');
  const [isAnonymous, setIsAnonymous] = useState(
    typeof initialDraft.isAnonymous === 'boolean' ? initialDraft.isAnonymous : true,
  );
  const [message, setMessage] = useState(initialDraft.message || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<SecretMessageRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [sentHistory, setSentHistory] = useState<LocalSecretSummary[]>(() =>
    readLocalJson<LocalSecretSummary[]>(STORAGE_KEYS.secretHistory, []),
  );
  const submittingRef = useRef(false);

  const [loaded, setLoaded] = useState<SecretMessageRecord | null>(null);
  const [loadingCode, setLoadingCode] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (codeParam || created) return;
    if (!senderName && !recipientName && !message) return;
    writeLocalJson(STORAGE_KEYS.secretDraft, { senderName, recipientName, isAnonymous, message });
  }, [senderName, recipientName, isAnonymous, message, codeParam, created]);

  useEffect(() => {
    if (!codeParam) {
      setLoaded(null);
      setRevealed(false);
      return;
    }
    let cancelled = false;
    setLoadingCode(true);
    setError(null);
    fetchSecretMessageByCode(codeParam)
      .then((res) => {
        if (!cancelled) setLoaded(res);
      })
      .catch(() => {
        if (!cancelled) setError('Could not retrieve this note right now.');
      })
      .finally(() => {
        if (!cancelled) setLoadingCode(false);
      });
    return () => {
      cancelled = true;
    };
  }, [codeParam]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (message.trim().length < 5) {
      setError('Please write a message of at least 5 characters.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createSecretMessage({
        senderName: isAnonymous ? 'Anonymous' : senderName.trim(),
        recipientName: recipientName.trim(),
        isAnonymous,
        message: message.trim(),
      });
      removeLocalKey(STORAGE_KEYS.secretDraft);
      const entry: LocalSecretSummary = {
        accessCode: saved.accessCode,
        recipientName: saved.recipientName,
        isAnonymous: saved.isAnonymous,
        createdAt: new Date().toISOString(),
      };
      setSentHistory((prev) => {
        const updated = [entry, ...prev.filter((item) => item.accessCode !== saved.accessCode)].slice(0, 15);
        writeLocalJson(STORAGE_KEYS.secretHistory, updated);
        return updated;
      });
      setCreated(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seal your message right now.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCopy = async (code: string) => {
    const url = `${window.location.origin}/secret/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setError('Could not copy automatically. Select and copy the link manually.');
    }
  };

  if (codeParam) {
    return (
      <div className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-2xl flex-col justify-center px-5 py-12">
        {loadingCode ? (
          <div className="flex flex-col items-center gap-3 py-20 text-[#6B5B51]">
            <Loader2 className="h-6 w-6 animate-spin text-[#6F91A8]" />
            <p className="text-sm">Finding your sealed note...</p>
          </div>
        ) : loaded ? (
          !revealed ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="storybook-card rounded-3xl px-7 py-12 text-center"
            >
              <p className="text-xs tracking-[0.2em] text-[#6F91A8] uppercase">
                A New Year Note Awaits
              </p>
              <h1 className="font-display mt-3 text-3xl text-[#2E241E] sm:text-4xl">
                {loaded.recipientName ? `For ${loaded.recipientName}` : 'Someone left you a message'}
              </h1>
              <p className="mt-2 text-sm text-[#6B5B51]">
                Sent by {loaded.isAnonymous ? 'an anonymous friend' : loaded.senderName}
              </p>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-[#6F91A8] px-8 py-3 text-base font-medium text-[#FFFDF8] hover:bg-[#5B7B91]"
              >
                Open message
              </button>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
              <AntiqueBookSheet
                leftHeader={loaded.recipientName ? `To ${loaded.recipientName}` : 'Secret Note'}
                rightHeader="Dear 2027"
              >
                <p className="whitespace-pre-line">{loaded.message}</p>

                <div className="mt-8 flex items-center justify-between border-t border-[#5B3D22]/20 pt-4">
                  <span className="text-[30px] font-semibold text-[#23150D]">
                    — {loaded.isAnonymous ? 'Anonymous' : loaded.senderName}
                  </span>
                  <span className="font-sans text-xs text-[#4E341D]/65">
                    {loaded.createdAt ? loaded.createdAt.toLocaleDateString() : '2027'}
                  </span>
                </div>
              </AntiqueBookSheet>

              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => onNavigate('/secrets')}
                  className="inline-flex min-h-[48px] items-center rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-6 py-2.5 text-sm font-medium text-[#2E241E] hover:border-[#6F91A8]"
                >
                  Write a reply or secret note
                </button>
              </div>
            </motion.div>
          )
        ) : (
          <div className="text-center">
            <h1 className="font-display text-3xl text-[#2E241E]">Message Not Found</h1>
            <p className="mt-3 text-sm text-[#6B5B51]">
              {error || 'This access code does not match a saved message.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/secrets')}
              className="mt-6 min-h-[48px] rounded-full bg-[#6F91A8] px-7 py-2.5 text-sm font-medium text-[#FFFDF8]"
            >
              Send a Secret Message
            </button>
          </div>
        )}
      </div>
    );
  }

  if (created) {
    const shareUrl = `${window.location.origin}/secret/${created.accessCode}`;
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-14 text-center">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <p className="font-hand text-3xl text-[#6F91A8]">Sealed with care</p>
          <h1 className="font-display mt-1 text-3xl text-[#2E241E] sm:text-4xl">
            Your secret link is ready
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51]">
            Share this link with {created.recipientName || 'your recipient'}. Remember, anyone who holds this generated link can read the message.
          </p>

          <div className="storybook-card mt-8 rounded-2xl p-6 text-left">
            <p className="text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
              Access Code: {created.accessCode}
            </p>
            <input
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-2 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8] px-3.5 py-3 text-sm text-[#2E241E]"
            />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => handleCopy(created.accessCode)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#6F91A8] px-6 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-[#5B7B91]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Link Copied' : 'Copy shareable link'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`/secret/${created.accessCode}`)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-6 py-2.5 text-sm text-[#2E241E]"
              >
                Preview message
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreated(null);
              setMessage('');
              setRecipientName('');
              removeLocalKey(STORAGE_KEYS.secretDraft);
            }}
            className="mt-8 min-h-[44px] text-sm text-[#6B5B51] hover:text-[#2E241E]"
          >
            Write another secret message
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#6187A1] uppercase">Little Secrets</p>
        <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-4xl">
          Say what went unsaid
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51] sm:text-base">
          Send a warm thank-you, quiet wish, or New Year note to someone special using a unique link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="storybook-card space-y-5 rounded-2xl p-5 sm:p-8">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#2E241E]">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
            className="h-4 w-4 accent-[#6F91A8]"
          />
          Send anonymously
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!isAnonymous && (
            <div>
              <label htmlFor="secret-sender" className="block text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
                From
              </label>
              <input
                id="secret-sender"
                type="text"
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E]"
              />
            </div>
          )}

          <div className={isAnonymous ? 'sm:col-span-2' : ''}>
            <label htmlFor="secret-recipient" className="block text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
              To (Optional)
            </label>
            <input
              id="secret-recipient"
              type="text"
              maxLength={80}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Who is this note for?"
              className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="secret-message" className="text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
              Your Message
            </label>
            <span className="tabular-nums text-xs text-[#6B5B51]">{message.length}/1500</span>
          </div>
          <textarea
            id="secret-message"
            required
            rows={5}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something honest and warm..."
            className="mt-1.5 w-full resize-y rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base leading-relaxed text-[#2E241E]"
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-[#E1EBF2]/65 px-4 py-3 text-xs leading-relaxed text-[#425A6B]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Privacy notice: secret messages are not listed publicly, but anyone who holds the generated link or access code can read this message.
          </span>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-[#F4E1DC] px-4 py-3 text-sm text-[#7D3A2D]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#6F91A8] px-8 py-3 text-base font-medium text-[#FFFDF8] hover:bg-[#5B7B91] disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submitting ? 'Sealing Message...' : 'Generate secret link'}
        </button>
      </form>

      {sentHistory.length > 0 && (
        <div className="mt-10 border-t border-[#6E5A44]/12 pt-7">
          <h2 className="font-display text-xl text-[#2E241E]">Links created on this device</h2>
          <p className="mt-1 text-xs text-[#6B5B51]">
            Saved locally so you can reopen or share them again after refreshing.
          </p>
          <div className="mt-3 divide-y divide-[#6E5A44]/12">
            {sentHistory.map((item) => (
              <button
                key={item.accessCode}
                type="button"
                onClick={() => onNavigate(`/secret/${item.accessCode}`)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-sm text-[#2E241E] hover:text-[#6187A1]"
              >
                <span>{item.recipientName ? `Note for ${item.recipientName}` : 'Secret note'}</span>
                <span className="text-xs text-[#6B5B51]">
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
