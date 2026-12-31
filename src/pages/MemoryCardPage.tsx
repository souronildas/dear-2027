import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { IMAGE_ASSETS, JOURNEYS } from '../data/content.ts';
import { readLocalJson, STORAGE_KEYS, writeLocalJson } from '../utils/storage.ts';
import type { JourneyKey } from '../types/index.ts';

interface MemoryCardPageProps {
  defaultName: string;
  selectedJourney: JourneyKey;
  defaultWish: string;
  onSelectJourney: (key: JourneyKey) => void;
}

type CardFormat = 'post' | 'story';
type BackdropKey = 'cream' | 'blue' | 'lavender' | 'blush' | 'mint' | 'twilight';
type IllustrationKey = 'garden' | 'farewell' | 'panda' | 'celebration' | 'none';

const BACKDROPS: {
  key: BackdropKey;
  label: string;
  top: string;
  bottom: string;
  border: string;
  heading: string;
  body: string;
  accent: string;
  subtle: string;
  dark?: boolean;
  swatch: string;
}[] = [
  {
    key: 'cream',
    label: 'Warm Cream',
    top: '#FDF9F1',
    bottom: '#F1E7D6',
    border: 'rgba(138, 107, 74, 0.34)',
    heading: '#2E241E',
    body: '#4A3C33',
    accent: '#B56E5E',
    subtle: '#6B5B51',
    swatch: '#F7EFE0',
  },
  {
    key: 'blue',
    label: 'Pastel Blue',
    top: '#F1F7FB',
    bottom: '#DAE8F2',
    border: 'rgba(97, 135, 161, 0.38)',
    heading: '#263845',
    body: '#3C5363',
    accent: '#4F7794',
    subtle: '#5A7385',
    swatch: '#E1EEF6',
  },
  {
    key: 'lavender',
    label: 'Lavender',
    top: '#F6F3FB',
    bottom: '#E4DDF0',
    border: 'rgba(123, 108, 158, 0.38)',
    heading: '#312A42',
    body: '#4B425E',
    accent: '#6F5F96',
    subtle: '#675B7D',
    swatch: '#EAE4F4',
  },
  {
    key: 'blush',
    label: 'Blush Pink',
    top: '#FCF4F5',
    bottom: '#F1DADF',
    border: 'rgba(181, 110, 120, 0.36)',
    heading: '#42282C',
    body: '#5C3B40',
    accent: '#A65B68',
    subtle: '#7B565C',
    swatch: '#F6E4E8',
  },
  {
    key: 'mint',
    label: 'Soft Mint',
    top: '#F2F9F4',
    bottom: '#D8EBE0',
    border: 'rgba(104, 145, 113, 0.38)',
    heading: '#263A2B',
    body: '#3E5744',
    accent: '#547D5C',
    subtle: '#57735D',
    swatch: '#E1F0E6',
  },
  {
    key: 'twilight',
    label: 'Starry Night',
    top: '#1D1833',
    bottom: '#35294F',
    border: 'rgba(230, 199, 122, 0.4)',
    heading: '#FFFFFF',
    body: '#F6F0E7',
    accent: '#E6C77A',
    subtle: 'rgba(246, 240, 231, 0.72)',
    dark: true,
    swatch: '#272042',
  },
];

const ILLUSTRATIONS: { key: IllustrationKey; label: string; src: string | null }[] = [
  { key: 'garden', label: 'Garden Friends', src: IMAGE_ASSETS.welcomeGarden },
  { key: 'farewell', label: 'Warm Goodbye', src: IMAGE_ASSETS.closingFarewell },
  { key: 'panda', label: 'Cozy Panda', src: IMAGE_ASSETS.pandaLavender },
  { key: 'celebration', label: 'Celebration', src: IMAGE_ASSETS.celebration },
  { key: 'none', label: 'Text Only', src: null },
];

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function MemoryCardPage({
  defaultName,
  selectedJourney,
  defaultWish,
  onSelectJourney,
}: MemoryCardPageProps) {
  const initialDraft = readLocalJson<{
    name?: string;
    wish?: string;
    format?: CardFormat;
    backdropKey?: BackdropKey;
    illustrationKey?: IllustrationKey;
  }>(STORAGE_KEYS.memoryDraft, {});

  const [name, setName] = useState(
    typeof initialDraft.name === 'string' && initialDraft.name ? initialDraft.name : defaultName || '',
  );
  const [wish, setWish] = useState(
    typeof initialDraft.wish === 'string' && initialDraft.wish
      ? initialDraft.wish
      : defaultWish || 'May 2027 bring quiet courage, warm mornings, and stories worth keeping.',
  );
  const [format, setFormat] = useState<CardFormat>(
    initialDraft.format === 'post' || initialDraft.format === 'story' ? initialDraft.format : 'story',
  );
  const [backdropKey, setBackdropKey] = useState<BackdropKey>(
    BACKDROPS.some((b) => b.key === initialDraft.backdropKey)
      ? (initialDraft.backdropKey as BackdropKey)
      : 'cream',
  );
  const [illustrationKey, setIllustrationKey] = useState<IllustrationKey>(
    ILLUSTRATIONS.some((i) => i.key === initialDraft.illustrationKey)
      ? (initialDraft.illustrationKey as IllustrationKey)
      : 'garden',
  );
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    const result = writeLocalJson(STORAGE_KEYS.memoryDraft, {
      name,
      wish,
      format,
      backdropKey,
      illustrationKey,
    });
    if (!result.ok) {
      setErrorNotice(result.error);
    }
  }, [name, wish, format, backdropKey, illustrationKey]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Record<string, HTMLImageElement | null>>({});
  const [assetVersion, setAssetVersion] = useState(0);

  const journey = JOURNEYS.find((j) => j.key === selectedJourney) || JOURNEYS[0];
  const theme = BACKDROPS.find((b) => b.key === backdropKey) || BACKDROPS[0];
  const chosenArt = ILLUSTRATIONS.find((i) => i.key === illustrationKey) || ILLUSTRATIONS[0];

  useEffect(() => {
    const src = theme.dark && !chosenArt.src ? IMAGE_ASSETS.memoryBackdrop : chosenArt.src;
    if (!src || loadedImagesRef.current[src] !== undefined) return;
    let active = true;
    loadImage(src).then((img) => {
      if (active) {
        loadedImagesRef.current[src] = img;
        setAssetVersion((v) => v + 1);
      }
    });
    return () => {
      active = false;
    };
  }, [chosenArt.src, theme.dark]);

  const drawCard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      await document.fonts.ready;
    } catch {}

    const width = 1080;
    const height = format === 'story' ? 1920 : 1350;
    canvas.width = width;
    canvas.height = height;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, width * 0.2, height);
    bg.addColorStop(0, theme.top);
    bg.addColorStop(1, theme.bottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Optional soft watercolor wash circles on pastel cards
    if (!theme.dark) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      const g1 = ctx.createRadialGradient(180, 260, 20, 180, 260, 420);
      g1.addColorStop(0, '#FFFFFF');
      g1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    } else if (loadedImagesRef.current[IMAGE_ASSETS.memoryBackdrop]) {
      const img = loadedImagesRef.current[IMAGE_ASSETS.memoryBackdrop];
      if (img) {
        const scale = Math.max(width / img.width, height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.globalAlpha = 0.45;
        ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
        ctx.globalAlpha = 1;
      }
    }

    // Outer storybook frame
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 28);
    ctx.stroke();

    ctx.strokeStyle = theme.border;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 74, 74, width - 148, height - 148, 20);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    const centerX = width / 2;
    const isStory = format === 'story';
    let cursorY = isStory ? 210 : 165;

    ctx.font = '600 24px "Nunito", sans-serif';
    ctx.fillStyle = theme.accent;
    ctx.fillText('A NEW CHAPTER  ·  2027', centerX, cursorY);

    cursorY += isStory ? 115 : 95;
    ctx.font = '500 104px "Playfair Display", Georgia, serif';
    ctx.fillStyle = theme.heading;
    ctx.fillText('Dear 2027', centerX, cursorY);

    // Optional character illustration framed softly
    const artImg = chosenArt.src ? loadedImagesRef.current[chosenArt.src] : null;
    if (chosenArt.src && artImg) {
      cursorY += isStory ? 70 : 48;
      const boxW = isStory ? 560 : 460;
      const boxH = chosenArt.key === 'celebration' ? Math.round(boxW * 0.56) : Math.round(boxW * 0.72);
      const boxX = centerX - boxW / 2;

      ctx.save();
      drawRoundedRect(ctx, boxX, cursorY, boxW, boxH, 32);
      ctx.clip();

      if (!theme.dark) {
        ctx.fillStyle = 'rgba(255, 253, 248, 0.8)';
        ctx.fillRect(boxX, cursorY, boxW, boxH);
      }
      const imgScale = Math.max(boxW / artImg.width, boxH / artImg.height);
      const iw = artImg.width * imgScale;
      const ih = artImg.height * imgScale;
      ctx.drawImage(artImg, boxX + (boxW - iw) / 2, cursorY + (boxH - ih) / 2, iw, ih);
      ctx.restore();

      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, boxX, cursorY, boxW, boxH, 32);
      ctx.stroke();

      cursorY += boxH + (isStory ? 92 : 68);
    } else {
      cursorY += isStory ? 140 : 100;
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - 110, cursorY - 52);
      ctx.lineTo(centerX + 110, cursorY - 52);
      ctx.stroke();
    }

    // Recipient name
    ctx.font = '600 64px "Caveat", cursive';
    ctx.fillStyle = theme.accent;
    ctx.fillText(
      name.trim() ? `For ${name.trim()}` : 'For a Beautiful Tomorrow',
      centerX,
      cursorY,
    );

    cursorY += isStory ? 90 : 70;
    ctx.font = '600 24px "Nunito", sans-serif';
    ctx.fillStyle = theme.subtle;
    ctx.fillText('MY 2027 JOURNEY', centerX, cursorY);

    cursorY += isStory ? 66 : 56;
    ctx.font = '500 54px "Playfair Display", Georgia, serif';
    ctx.fillStyle = theme.heading;
    ctx.fillText(journey.title, centerX, cursorY);

    cursorY += 46;
    ctx.font = '500 26px "Nunito", sans-serif';
    ctx.fillStyle = theme.accent;
    ctx.fillText(journey.subtitle, centerX, cursorY);

    // Wish quote
    cursorY += isStory ? 110 : 82;
    ctx.font = 'italic 38px "Playfair Display", Georgia, serif';
    ctx.fillStyle = theme.body;
    const wishLines = wrapLines(ctx, `“${wish.trim() || journey.essence}”`, 780).slice(0, 4);
    wishLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, cursorY + idx * 58);
    });

    // Footer
    const bottomY = height - (isStory ? 155 : 120);
    ctx.font = '500 24px "Nunito", sans-serif';
    ctx.fillStyle = theme.subtle;
    ctx.fillText('A new chapter. A thousand possibilities.', centerX, bottomY);

    ctx.font = '600 32px "Caveat", cursive';
    ctx.fillStyle = theme.accent;
    ctx.fillText('May your next chapter be a beautiful one.', centerX, bottomY + 46);
  }, [assetVersion, chosenArt.key, chosenArt.src, format, journey, name, theme, wish]);

  useEffect(() => {
    drawCard();
  }, [drawCard]);

  const handleDownload = () => {
    setErrorNotice(null);
    setNotice(null);
    const canvas = canvasRef.current;
    if (!canvas) {
      setErrorNotice('Your card preview is still loading. Please try again in a moment.');
      return;
    }
    try {
      const url = canvas.toDataURL('image/png');
      if (!url || !url.startsWith('data:image/png')) {
        throw new Error('Export failed');
      }
      const link = document.createElement('a');
      link.href = url;
      const slug = (name.trim() || '2027').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `dear-2027-${slug}-${format}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setNotice('Your keepsake PNG memory card has been downloaded.');
      window.setTimeout(() => setNotice(null), 2800);
    } catch {
      setErrorNotice('Unable to export this card as PNG in your browser. Try switching to Text Only illustration or taking a screenshot.');
    }
  };

  const handleShare = async () => {
    setErrorNotice(null);
    const canvas = canvasRef.current;
    if (!canvas) {
      setErrorNotice('Your card preview is still loading. Please try again in a moment.');
      return;
    }
    const shareUrl = `${window.location.origin}${name.trim() ? `/?to=${encodeURIComponent(name.trim())}` : ''}`;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (blob && navigator.canShare) {
        const file = new File([blob], 'dear-2027-memory-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Dear 2027',
            text: `My 2027 journey: ${journey.title}`,
            files: [file],
          });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({
          title: 'Dear 2027',
          text: `My 2027 journey: ${journey.title} — "${wish}"`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setNotice('Share link copied! Download the PNG above to share anywhere.');
      window.setTimeout(() => setNotice(null), 3200);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorNotice('Unable to share automatically. Please download the PNG or copy the link instead.');
    }
  };

  const handleCopySite = async () => {
    const url = `${window.location.origin}${name.trim() ? `/?to=${encodeURIComponent(name.trim())}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setNotice('Please copy the URL from your browser address bar.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#C27364] uppercase">
          A Memory to Keep
        </p>
        <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-5xl">
          Create My 2027 Memory Card
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51] sm:text-base">
          Choose a soft pastel backdrop, your favorite storybook friend, and download a crisp PNG keepsake.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="storybook-card space-y-5 rounded-2xl p-5 sm:p-7 lg:col-span-5">
          {/* Card Format */}
          <div>
            <span className="block text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
              Card Format
            </span>
            <div className="mt-2 inline-flex rounded-full border border-[#6E5A44]/18 bg-[#FAF4E8] p-1">
              <button
                type="button"
                onClick={() => setFormat('story')}
                className={`min-h-[42px] rounded-full px-5 text-xs font-semibold transition-colors ${
                  format === 'story' ? 'bg-[#C27364] text-[#FFFDF8]' : 'text-[#6B5B51]'
                }`}
              >
                Story (9:16)
              </button>
              <button
                type="button"
                onClick={() => setFormat('post')}
                className={`min-h-[42px] rounded-full px-5 text-xs font-semibold transition-colors ${
                  format === 'post' ? 'bg-[#C27364] text-[#FFFDF8]' : 'text-[#6B5B51]'
                }`}
              >
                Post (4:5)
              </button>
            </div>
          </div>

          {/* Pastel Background Selector */}
          <div>
            <span className="block text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
              Background Palette
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {BACKDROPS.map((b) => {
                const active = b.key === backdropKey;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setBackdropKey(b.key)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#C27364] bg-[#FFFDF8] text-[#2E241E] shadow-sm'
                        : 'border-[#6E5A44]/16 bg-[#FAF4E8]/60 text-[#6B5B51] hover:text-[#2E241E]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: b.swatch }}
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                    />
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Character Illustration Choice */}
          <div>
            <span className="block text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
              Illustration
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ILLUSTRATIONS.map((art) => {
                const active = art.key === illustrationKey;
                return (
                  <button
                    key={art.key}
                    type="button"
                    onClick={() => setIllustrationKey(art.key)}
                    className={`min-h-[40px] rounded-full border px-3.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#7B6C9E] bg-[#EFEBF6] text-[#2E241E]'
                        : 'border-[#6E5A44]/16 bg-[#FAF4E8]/60 text-[#6B5B51] hover:text-[#2E241E]'
                    }`}
                  >
                    {art.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name */}
          <div>
            <label htmlFor="card-name" className="block text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
              Your Name
            </label>
            <input
              id="card-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name or nickname"
              className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E]"
            />
          </div>

          {/* Journey */}
          <div>
            <label htmlFor="card-journey" className="block text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
              My 2027 Journey
            </label>
            <select
              id="card-journey"
              value={selectedJourney}
              onChange={(e) => onSelectJourney(e.target.value as JourneyKey)}
              className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E]"
            >
              {JOURNEYS.map((j) => (
                <option key={j.key} value={j.key}>
                  {j.title} — {j.subtitle}
                </option>
              ))}
            </select>
          </div>

          {/* Wish */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="card-wish" className="text-xs font-semibold tracking-[0.12em] text-[#6B5B51] uppercase">
                Personal Wish
              </label>
              <span className="tabular-nums text-xs text-[#6B5B51]">{wish.length}/200</span>
            </div>
            <textarea
              id="card-wish"
              rows={3}
              maxLength={200}
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              placeholder="Write the single wish you want to carry into 2027..."
              className="mt-1.5 w-full resize-none rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8]/75 px-4 py-3 text-base leading-relaxed text-[#2E241E]"
            />
          </div>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#C27364] px-6 py-3 text-base font-semibold text-[#FFFDF8] hover:bg-[#AE6153]"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-4 py-2 text-sm font-medium text-[#2E241E]"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
              <button
                type="button"
                onClick={handleCopySite}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-4 py-2 text-sm font-medium text-[#2E241E]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {errorNotice && (
            <p role="alert" className="rounded-xl border border-[#C27364]/40 bg-[#F4E1DC] px-4 py-2.5 text-sm text-[#7D3A2D]">
              {errorNotice}
            </p>
          )}
          {notice && !errorNotice && <p className="text-sm font-medium text-[#4F6D48]">{notice}</p>}
        </div>

        <div className="flex justify-center lg:col-span-7">
          <div
            className={`w-full overflow-hidden rounded-2xl border border-[#6E5A44]/20 shadow-[0_20px_48px_rgba(46,36,30,0.18)] ${
              format === 'story' ? 'max-w-[330px] sm:max-w-[360px]' : 'max-w-[440px]'
            }`}
          >
            <canvas ref={canvasRef} className="block h-auto w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
