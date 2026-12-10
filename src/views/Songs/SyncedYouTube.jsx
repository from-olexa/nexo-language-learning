import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// YouTube player through the IFrame API, so the app knows the playback time (for following the lyrics)
// and can seek (clicking a timed line). The API script is loaded once for the whole app.
let apiPromise = null;
function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

// onTime(seconds) fires about four times a second while playing; onPlaying(bool) when play/pause changes;
// onError(code) when YouTube refuses or fails to play the video (otherwise the player just stays black).
// rate: playback speed (1 = normal). getCurrentTime is in video time, so following the lyrics works at any speed.
const SyncedYouTube = forwardRef(function SyncedYouTube({ videoId, onTime, onPlaying, onError, autoplay = true, rate = 1 }, ref) {
  const holder = useRef(null);
  const player = useRef(null);
  const cb = useRef({ onTime, onPlaying, onError, rate });
  cb.current = { onTime, onPlaying, onError, rate };

  useImperativeHandle(ref, () => ({
    seekTo: (s) => { player.current?.seekTo?.(s, true); player.current?.playVideo?.(); },
    time: () => player.current?.getCurrentTime?.() ?? 0,
    isPlaying: () => player.current?.getPlayerState?.() === 1,
    play: () => player.current?.playVideo?.(),
    pause: () => player.current?.pauseVideo?.(),
  }), []);

  useEffect(() => {
    let timer = null, alive = true;
    loadApi().then((YT) => {
      if (!alive || !holder.current) return;
      player.current = new YT.Player(holder.current, {
        videoId, width: '100%', height: '100%',
        playerVars: { autoplay: autoplay ? 1 : 0, playsinline: 1, rel: 0 },
        events: {
          onReady: (e) => e.target.setPlaybackRate(cb.current.rate),
          onError: (e) => { clearInterval(timer); cb.current.onPlaying?.(false); cb.current.onError?.(e.data); },
          onStateChange: (e) => {
            const playing = e.data === YT.PlayerState.PLAYING;
            cb.current.onPlaying?.(playing);
            clearInterval(timer);
            if (playing) timer = setInterval(() => cb.current.onTime?.(player.current.getCurrentTime()), 250);
          },
        },
      });
    });
    return () => { alive = false; clearInterval(timer); player.current?.destroy?.(); player.current = null; };
  }, [videoId, autoplay]);

  useEffect(() => { player.current?.setPlaybackRate?.(rate); }, [rate]);

  return <div className="ks-sg-yt"><div ref={holder} /></div>;
});

export default SyncedYouTube;
