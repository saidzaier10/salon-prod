import { useMemo, useState } from 'react';

export function BarberLoadingScreen() {
  const [videoFailed, setVideoFailed] = useState(false);

  const canPlayVideo = useMemo(() => !videoFailed, [videoFailed]);

  return (
    <div className="loading-screen" role="status" aria-live="polite" aria-label="Chargement de l'application">
      {canPlayVideo && (
        <video
          className="loading-screen__video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setVideoFailed(true)}
        >
          <source src="/videos/barber-loading.mp4" type="video/mp4" />
          <source src="/videos/barber-loading.webm" type="video/webm" />
        </video>
      )}

      <div className="loading-screen__overlay" aria-hidden="true" />

      <div className="loading-screen__content">
        <p className="loading-screen__kicker">Salon Barber</p>
        <h1 className="loading-screen__title">Preparation de votre experience</h1>
        <div className="loading-screen__bar" />
      </div>
    </div>
  );
}

export default BarberLoadingScreen;
