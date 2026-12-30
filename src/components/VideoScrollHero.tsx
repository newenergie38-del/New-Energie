import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MessageCircle, PhoneCall } from 'lucide-react';
import { CONTACT } from '../data/content';
import { useSiteData } from '../context/SiteDataContext';

const SLIDE_DURATION_MS = 4500;

export default function VideoScrollHero() {
  const { settings, heroSequences, whatsappHref, onWhatsAppClick, onPhoneClick } = useSiteData();
  const sequences = heroSequences.filter((s) => s.active);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const safeIndex = sequences.length > 0 ? activeIndex % sequences.length : 0;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();

    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, [reducedMotion, settings.heroVideoUrl]);

  useEffect(() => {
    if (reducedMotion || isPaused || sequences.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % sequences.length);
      setCycleKey((k) => k + 1);
    }, SLIDE_DURATION_MS);

    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, sequences.length, safeIndex]);

  const handleSelectSequence = (idx: number) => {
    setActiveIndex(idx);
    setCycleKey((k) => k + 1);
  };

  if (sequences.length === 0) return null;

  if (reducedMotion) {
    return (
      <section id="accueil" className="relative w-full bg-[#042a38] pt-16 sm:pt-[72px] text-white">
        <div className="relative min-h-[70vh] w-full overflow-hidden">
          <img
            src={CONTACT.videoPoster}
            alt={`Techniciens ${settings.brandName} installant des panneaux solaires`}
            className="absolute inset-0 h-full w-full object-cover object-[55%_42%] md:object-center"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#042a38]/70 via-[#042a38]/50 to-[#042a38]/88" />
          <div className="relative z-10 mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center px-6 py-20 text-center">
            <h1 className="text-[clamp(2rem,4.5vw,3.75rem)] font-extrabold leading-[1.12] tracking-tight text-white">
              {sequences[0].title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg font-medium text-white/90 sm:text-xl">
              {sequences[0].subtitle}
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-5xl space-y-10 px-6 py-16">
          {sequences.slice(1).map((seq) => (
            <div
              key={seq.id}
              className="rounded-2xl border border-[#23aad1]/25 bg-[#06384a] p-8 text-center sm:p-10"
            >
              <h2 className="text-[clamp(1.6rem,3vw,2.5rem)] font-extrabold tracking-tight text-white">
                {seq.title}
              </h2>
              <p className="mt-3 text-base font-medium text-white/85 sm:text-lg">{seq.subtitle}</p>
              {seq.showCtas && (
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWhatsAppClick}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ef6122] px-7 py-3 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#d44d12] sm:w-auto"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Demander un devis
                  </a>
                  <a
                    href={settings.phoneHref}
                    onClick={onPhoneClick}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/40 bg-[#08617a] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#064c61] sm:w-auto"
                  >
                    <PhoneCall className="h-5 w-5" />
                    Appeler
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      id="accueil"
      className="relative flex h-screen min-h-[580px] w-full items-center justify-center overflow-hidden bg-[#042a38] pt-16 sm:pt-[72px]"
      aria-label={`Présentation visuelle ${settings.brandName}`}
    >
      <video
        key={settings.heroVideoUrl}
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover object-[55%_42%] md:object-center"
        poster={CONTACT.videoPoster}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
      >
        <source src={settings.heroVideoUrl} type="video/mp4" />
      </video>

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#042a38]/65 via-[#042a38]/38 to-[#042a38]/78"
      />

      <div className="relative z-10 flex h-full w-full max-w-6xl items-center justify-center px-6 sm:px-10 lg:px-12">
        {sequences.map((seq, idx) => {
          const isActive = idx === safeIndex;
          const isLeft = seq.align === 'left';
          return (
            <div
              key={seq.id}
              aria-hidden={!isActive}
              onMouseEnter={() => {
                if (seq.showCtas && isActive) setIsPaused(true);
              }}
              onMouseLeave={() => {
                if (seq.showCtas) setIsPaused(false);
              }}
              className={`absolute inset-x-6 top-1/2 -translate-y-1/2 transition-all duration-700 ease-out sm:inset-x-10 lg:inset-x-12 ${
                isLeft ? 'text-left' : 'text-center'
              } ${
                isActive
                  ? 'pointer-events-auto translate-y-[-50%] opacity-100'
                  : 'pointer-events-none translate-y-[-42%] opacity-0'
              }`}
            >
              <div className={isLeft ? 'max-w-2xl' : 'mx-auto max-w-3xl'}>
                <div
                  aria-hidden="true"
                  className={`ne-spectrum-bar mb-5 h-1.5 w-20 rounded-full ${
                    isLeft ? '' : 'mx-auto'
                  }`}
                />

                {idx === 0 ? (
                  <h1 className="text-[clamp(2rem,4.6vw,4rem)] font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(4,42,56,0.6)]">
                    {seq.title}
                  </h1>
                ) : (
                  <h2 className="text-[clamp(2rem,4.4vw,3.75rem)] font-extrabold leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(4,42,56,0.6)]">
                    {seq.title}
                  </h2>
                )}

                <p className="mt-5 text-[clamp(1.05rem,1.9vw,1.4rem)] font-medium leading-relaxed text-white/92 drop-shadow-[0_2px_12px_rgba(4,42,56,0.65)]">
                  {seq.subtitle}
                </p>

                {seq.showCtas && (
                  <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onWhatsAppClick}
                      tabIndex={isActive ? 0 : -1}
                      className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#ef6122] px-8 py-3.5 text-sm font-bold text-white shadow-[0_10px_28px_rgba(239,97,34,0.42)] transition-colors duration-200 hover:bg-[#d44d12] sm:w-auto sm:text-base"
                    >
                      <MessageCircle className="h-5 w-5" />
                      Demander un devis
                    </a>
                    <a
                      href={settings.phoneHref}
                      onClick={onPhoneClick}
                      tabIndex={isActive ? 0 : -1}
                      className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl border border-white/50 bg-[#08617a]/80 px-8 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-colors duration-200 hover:bg-[#08617a] sm:w-auto sm:text-base"
                    >
                      <PhoneCall className="h-5 w-5" />
                      Appeler
                    </a>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-7 left-0 right-0 z-20 flex flex-col items-center gap-4 px-6">
        {sequences.length > 1 && (
          <div className="flex w-full max-w-md items-center gap-3">
            <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                key={cycleKey}
                className="ne-spectrum-bar h-full w-full origin-left rounded-full"
                style={{
                  animation: isPaused
                    ? 'none'
                    : `neProgressFill ${SLIDE_DURATION_MS}ms linear forwards`,
                  transform: isPaused ? 'scaleX(1)' : undefined,
                }}
              />
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Séquences">
              {sequences.map((seq, idx) => (
                <button
                  key={seq.id}
                  type="button"
                  role="tab"
                  aria-selected={safeIndex === idx}
                  onClick={() => handleSelectSequence(idx)}
                  aria-label={`Afficher la séquence ${idx + 1} : ${seq.title}`}
                  className={`h-2.5 rounded-full transition-all duration-200 ${
                    safeIndex === idx
                      ? 'w-7 bg-[#f9cc3e]'
                      : 'w-2.5 bg-white/45 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <a
          href="#services"
          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-white/85 transition-colors hover:text-[#f9cc3e]"
        >
          <span>Découvrir nos services</span>
          <ChevronDown className="h-4 w-4 text-[#f9cc3e]" />
        </a>
      </div>
    </section>
  );
}
