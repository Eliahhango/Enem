"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";

interface CinemaVideoPlayerProps {
  src: string;
  poster?: string | null;
  title: string;
}

function isHlsStream(url: string): boolean {
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  return clean.endsWith(".m3u8");
}

export function CinemaVideoPlayer({
  src,
  poster,
  title,
}: CinemaVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setErrorMsg("");

    let hlsInstance: { destroy: () => void } | null = null;
    let cancelled = false;

    async function setup() {
      if (!video) return;

      if (
        isHlsStream(src) &&
        !video.canPlayType("application/vnd.apple.mpegurl")
      ) {
        try {
          const mod = await import("hls.js");
          const Hls = mod.default;
          if (cancelled) return;
          if (Hls.isSupported()) {
            const hls = new Hls({ enableWorker: true });
            hlsInstance = hls;
            hls.loadSource(src);
            hls.attachMedia(video);
            hls.on(Hls.Events.ERROR, (_evt, data) => {
              if (data.fatal) {
                setErrorMsg(
                  "Unable to load this HLS stream. Check CORS or stream availability."
                );
              }
            });
            return;
          }
        } catch {
          if (!cancelled) {
            setErrorMsg("Unable to initialize HLS playback for this stream.");
          }
          return;
        }
      }

      video.src = src;
    }

    setup();

    return () => {
      cancelled = true;
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [src]);

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={videoRef}
        controls
        autoPlay
        playsInline
        preload="metadata"
        poster={poster || undefined}
        aria-label={title}
        onError={() =>
          setErrorMsg(
            "This video URL could not be played directly in the browser."
          )
        }
        className="w-full h-full object-contain bg-black"
      />

      {errorMsg && (
        <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-400" />
          <p className="text-sm font-medium text-white">{errorMsg}</p>
          <p className="text-xs text-zinc-400 max-w-md">
            Ensure the stream is a direct HTTPS MP4/WebM/HLS (.m3u8) URL with CORS enabled, or upload a video file.
          </p>
        </div>
      )}
    </div>
  );
}
