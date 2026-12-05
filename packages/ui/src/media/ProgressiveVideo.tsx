import { useCallback, useEffect, useRef, useState } from "react";
import { MediaFrame, type MediaFrameDimensions } from "../components/surfaces/MediaFrame";
import { Button } from "../components/ui/button";
import { cn } from "../lib/cn";
import { useInViewport, useMediaEnvironment, useMediaLayoutEffect } from "./media-environment";
import type { MediaGroup, PlaybackIntent } from "./media-group";

export type ProgressiveVideoProps = {
  src: string;
  poster: string;
  dimensions: MediaFrameDimensions;
  label: string;
  preview?: boolean;
  playWithAudio?: boolean;
  group?: MediaGroup;
  className?: string;
  labels?: { play?: string; pause?: string; cancel?: string; playAudio?: string; pausePreview?: string; loading?: string; error?: string };
};

type VideoStatus = "poster" | "loading" | "playing" | "paused" | "error";
type Attempt = { intent: PlaybackIntent; audio: boolean };
type View = { src: string; group?: MediaGroup; status: VideoStatus; attempt?: Attempt };
type Player = {
  video: HTMLVideoElement;
  src: string;
  group?: MediaGroup;
  membership?: ReturnType<MediaGroup["register"]>;
  attempt?: Attempt;
  previewBlocked: boolean;
};

function unload(video: HTMLVideoElement) {
  if (!video.hasAttribute("src")) return;
  video.pause();
  video.removeAttribute("src");
  video.load();
}

export function ProgressiveVideo({
  className, dimensions, group, label, labels, playWithAudio = true, poster, preview = false, src
}: ProgressiveVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const section = useRef<HTMLElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const previewPause = useRef<HTMLButtonElement | null>(null);
  const playerRef = useRef<Player | null>(null);
  const inViewport = useInViewport(section);
  const { pageVisible, reducedMotion, saveData } = useMediaEnvironment();
  const [view, setView] = useState<View>({ src, group, status: "poster" });
  if (view.src !== src || view.group !== group) setView({ src, group, status: "poster" });

  const setPreviewPause = useCallback((next: HTMLButtonElement | null) => {
    const previous = previewPause.current;
    if (!next && previous?.ownerDocument.activeElement === previous) playButton.current?.focus({ preventScroll: true });
    previewPause.current = next;
  }, []);

  const stop = useCallback((player: Player, status: VideoStatus, releaseSource: boolean) => {
    if (playerRef.current !== player) return;
    const { attempt, video, src, group } = player;
    player.attempt = undefined;
    player.membership?.release();
    if (releaseSource) unload(video);
    else if (attempt) video.pause();
    setView({ src, group, status });
  }, []);

  useMediaLayoutEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const player: Player = { video, src, group, previewBlocked: false };
    playerRef.current = player;
    player.membership = group?.register(() => stop(player, "poster", true));
    return () => {
      player.membership?.dispose();
      if (playerRef.current !== player) return;
      playerRef.current = null;
      player.attempt = undefined;
      unload(video);
    };
  }, [group, src, stop]);

  const start = useCallback((player: Player, intent: PlaybackIntent) => {
    if (playerRef.current !== player || player.attempt?.intent === intent) return;
    if (intent === "preview" && (player.previewBlocked || player.attempt)) return;
    if (player.membership?.claim(intent) === false) return;

    const { video, src, group } = player;
    const attempt = { intent, audio: intent === "manual" && playWithAudio };
    if (intent === "manual") player.previewBlocked = true;
    player.attempt = attempt;
    setView({ src, group, status: "loading", attempt });
    video.muted = !attempt.audio;
    if (video.getAttribute("src") !== src) video.setAttribute("src", src);

    function failed() {
      if (playerRef.current !== player || player.attempt !== attempt) return;
      player.previewBlocked = true;
      stop(player, "error", true);
    }

    // A manual request must reach play before the browser's gesture handler exits.
    try {
      void Promise.resolve(video.play()).then(() => {
        if (playerRef.current === player && player.attempt === attempt) setView({ src, group, status: "playing", attempt });
      }, failed);
    } catch {
      failed();
    }
  }, [playWithAudio, stop]);

  const previewAllowed = preview && inViewport && pageVisible && !reducedMotion && !saveData;
  useEffect(() => {
    const player = playerRef.current;
    let current = true;
    queueMicrotask(() => {
      if (!current || !player || playerRef.current !== player) return;
      if (previewAllowed) start(player, "preview");
      else if (player.attempt?.intent === "preview") stop(player, "poster", true);
    });
    return () => { current = false; };
  }, [group, previewAllowed, src, start, stop]);

  const { status, attempt } = view;
  const manual = attempt?.intent === "manual";
  const previewActive = attempt?.intent === "preview";
  const action = manual && status === "loading" ? labels?.cancel ?? "Cancelar reprodução"
    : manual && status === "playing" ? labels?.pause ?? "Pausar vídeo"
    : previewActive && playWithAudio ? labels?.playAudio ?? "Reproduzir com áudio"
    : labels?.play ?? "Reproduzir vídeo";

  return (
    <section aria-label={label} className={cn("ui-progressive-video flex min-w-0 flex-col gap-2", className)} ref={section}>
      <MediaFrame alt={label} dimensions={dimensions} src={poster} renderImage={({ className, height, style, width }) => (
        <video
          aria-label={label}
          className={className}
          height={height}
          muted={!attempt?.audio}
          onEnded={(event) => {
            const player = playerRef.current;
            if (player?.attempt && player.video === event.currentTarget && player.video.ended) stop(player, "poster", true);
          }}
          onError={(event) => {
            const player = playerRef.current;
            if (player?.attempt && player.video === event.currentTarget && player.video.error) {
              player.previewBlocked = true;
              stop(player, "error", true);
            }
          }}
          playsInline
          poster={poster}
          preload="none"
          ref={videoRef}
          style={style}
          width={width}
        />
      )} />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button onClick={() => {
          const player = playerRef.current;
          if (!player) return;
          if (player.attempt?.intent === "manual") stop(player, "paused", status === "loading");
          else start(player, "manual");
        }} ref={playButton}>{action}</Button>
        {previewActive ? <Button onClick={() => {
          const player = playerRef.current;
          if (!player) return;
          player.previewBlocked = true;
          stop(player, "poster", true);
        }} ref={setPreviewPause} variant="outline">{labels?.pausePreview ?? "Pausar prévia"}</Button> : null}
        {status === "loading" ? <span className="text-sm text-[var(--ui-text-muted)]" role="status">{labels?.loading ?? "Carregando vídeo…"}</span> : null}
        {status === "error" ? <span className="text-sm text-[var(--ui-text-body)]" role="alert">{labels?.error ?? "Não foi possível reproduzir o vídeo."}</span> : null}
      </div>
    </section>
  );
}
