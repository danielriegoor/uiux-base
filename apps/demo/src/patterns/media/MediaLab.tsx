import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button, Card, CardBody, CardDescription, CardHeader, CardTitle, Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger, Field, ThemeScope, type MediaFrameFit, type MediaFrameImageProps,
  type ThemeScopeProps
} from "uiux-base";
import { createMediaGroup, MediaViewer, ProgressiveVideo, type MediaViewerItem } from "uiux-base/media";
import "uiux-base/media.css";
import motionPoster from "./assets/formas-em-movimento-poster.webp?no-inline";
import motionVideo from "./assets/formas-em-movimento.mp4?no-inline";
import portrait from "./assets/formas-retrato.webp?no-inline";
import landscape from "./assets/grade-paisagem.webp?no-inline";
import square from "./assets/paineis-quadrado.webp?no-inline";

type GallerySample = MediaViewerItem & {
  title: string;
  dimensions: { width: number; height: number };
};
type ThemeChoice = "neutral" | "a" | "b";

const gallery: GallerySample[] = [
  {
    id: "landscape", title: "Grade em paisagem", src: landscape,
    alt: "Composição horizontal com três blocos coloridos", dimensions: { width: 480, height: 270 }, ratio: 16 / 9
  },
  {
    id: "portrait", title: "Formas em retrato", src: portrait,
    alt: "Composição vertical com blocos em tons quentes e frios", dimensions: { width: 300, height: 420 }, ratio: 16 / 9
  },
  {
    id: "square", title: "Painéis em quadrado", src: square,
    alt: "Composição quadrada com quatro painéis coloridos", dimensions: { width: 384, height: 384 }, ratio: 16 / 9
  }
];

const appearances: Record<ThemeChoice, Pick<ThemeScopeProps, "theme" | "style">> = {
  neutral: {},
  a: {
    theme: "light",
    style: {
      "--ui-surface-panel": "#F0FAF8", "--ui-surface-muted": "#E1F1EF", "--ui-text-muted": "#5B6B82",
      "--ui-accent-solid": "#065F46", "--ui-accent-hover": "#134E4A", "--ui-on-accent": "#FFFFFF", "--ui-ring": "#087C5F",
      "--ui-radius-media": "14px"
    }
  },
  b: {
    theme: "dark",
    style: {
      "--ui-surface-panel": "#1E1A2B", "--ui-surface-muted": "#2C2438", "--ui-text-muted": "#A9B9CE",
      "--ui-accent-solid": "#E1C8F9", "--ui-accent-hover": "#E9D4FD", "--ui-on-accent": "#261333", "--ui-ring": "#D3AEFA",
      "--ui-radius-media": "22px"
    }
  }
};

const selectClasses = "h-11 w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]";
const wrapButton = "h-auto min-h-11 max-w-full whitespace-normal py-2";
const videoDimensions = { width: 320, height: 180 };
const rotation = { intervalMs: 2600, defaultPlaying: false };

function StandaloneSample() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (!video?.hasAttribute("src")) return;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    setMessage("");
    if (!video.hasAttribute("src")) video.src = motionVideo;
    void video.play().catch(() => { setMessage("Falha ao reproduzir a amostra independente."); });
  }

  return (
    <section aria-label="Vídeo independente" className="grid min-w-0 content-start gap-3">
      <h3 className="m-0 text-base font-semibold">Vídeo independente</h3>
      <video
        aria-label="Amostra de vídeo independente"
        className="block aspect-video w-full rounded-[var(--ui-radius-media,var(--radius-lg,0.5rem))] bg-[var(--ui-surface-muted)] object-contain"
        height={videoDimensions.height}
        loop
        muted
        onPause={() => setPlaying(false)}
        onPlaying={() => setPlaying(true)}
        playsInline
        poster={motionPoster}
        preload="none"
        ref={videoRef}
        width={videoDimensions.width}
      />
      <Button className={`${wrapButton} justify-self-start`} onClick={togglePlayback} type="button" variant="outline">
        {playing ? "Pausar vídeo independente" : "Reproduzir vídeo independente"}
      </Button>
      <p aria-atomic="true" className={message ? "m-0 text-sm text-[var(--ui-text-body)]" : "sr-only"} role="status">{message}</p>
    </section>
  );
}

export function MediaLab() {
  const [index, setIndex] = useState(0);
  const [fit, setFit] = useState<MediaFrameFit>("contain");
  const [theme, setTheme] = useState<ThemeChoice>("neutral");
  const [details, setDetails] = useState<string>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [mediaGroup] = useState(createMediaGroup);
  const items = useMemo(() => gallery.map((item) => ({ ...item, fit })), [fit]);
  const renderImage = useCallback((props: MediaFrameImageProps, item: GallerySample) => (
    <button
      aria-label={`Ver dimensões de ${item.title}`}
      className="absolute inset-0 overflow-hidden rounded-[inherit] bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ui-ring)]"
      onClick={() => setDetails(item.id)}
      type="button"
    >
      <img {...props} />
    </button>
  ), []);
  const current = items[index];
  const detailText = current && current.id === details
    ? `${current.title} · ${current.dimensions.width} × ${current.dimensions.height} px`
    : "";
  const viewer = (
    <div className="grid min-w-0 gap-2">
      <MediaViewer items={items} index={index} label="Galeria de imagens" onIndexChange={setIndex} prefetchNext renderImage={renderImage} rotation={rotation} />
      <p aria-atomic="true" className={detailText ? "m-0 wrap-anywhere text-sm text-[var(--ui-text-muted)]" : "sr-only"} role="status">
        {detailText}
      </p>
    </div>
  );

  return (
    <ThemeScope className="grid min-w-0 gap-4" preset="modern" {...appearances[theme]}>
      <Card as="section" className="min-w-0">
        <CardHeader>
          <CardTitle>Galeria de amostras</CardTitle>
          <CardDescription>Use os botões, as setas do teclado ou o gesto horizontal para navegar. Toque na imagem para consultar as dimensões.</CardDescription>
        </CardHeader>
        <CardBody className="grid min-w-0 gap-3">
          <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
            <div className="flex min-w-0 flex-wrap items-end gap-3">
              <Field
                label="Enquadramento da imagem"
                renderControl={(getControlProps) => (
                  <select {...getControlProps()} className={selectClasses} onChange={(event) => setFit(event.currentTarget.value as MediaFrameFit)} value={fit}>
                    <option value="contain">Imagem inteira</option>
                    <option value="cover">Preencher o quadro</option>
                  </select>
                )}
              />
              <Field
                label="Tema da amostra"
                renderControl={(getControlProps) => (
                  <select {...getControlProps()} className={selectClasses} onChange={(event) => setTheme(event.currentTarget.value as ThemeChoice)} value={theme}>
                    <option value="neutral">Neutro</option>
                    <option value="a">Marca A</option>
                    <option value="b">Marca B</option>
                  </select>
                )}
              />
              <DialogTrigger asChild>
                <Button className={wrapButton} type="button" variant="outline">Visualizar em diálogo</Button>
              </DialogTrigger>
            </div>
            {dialogOpen ? (
              <DialogContent className="min-w-0 max-w-3xl gap-3 p-3 sm:p-4">
                <DialogHeader className="pe-11">
                  <DialogTitle>Galeria ampliada</DialogTitle>
                  <DialogDescription>A seleção acompanha a galeria da página.</DialogDescription>
                </DialogHeader>
                {viewer}
              </DialogContent>
            ) : viewer}
          </Dialog>
        </CardBody>
      </Card>

      <Card as="section" className="min-w-0">
        <CardHeader>
          <CardTitle>Reprodução de amostras</CardTitle>
          <CardDescription>Os vídeos do grupo alternam a reprodução entre si. A amostra independente usa controle próprio.</CardDescription>
        </CardHeader>
        <CardBody className="grid min-w-0 gap-4">
          <label className="flex min-h-11 min-w-0 items-center gap-2 text-sm text-[var(--ui-text-body)]">
            <input checked={preview} className="h-4 w-4 shrink-0 accent-[var(--ui-accent-solid)]" onChange={(event) => setPreview(event.currentTarget.checked)} type="checkbox" />
            Ativar prévia sem áudio no vídeo A
          </label>
          <div className="grid min-w-0 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            <ProgressiveVideo dimensions={videoDimensions} group={mediaGroup} label="Vídeo do grupo A" poster={motionPoster} preview={preview} src={motionVideo} />
            <ProgressiveVideo dimensions={videoDimensions} group={mediaGroup} label="Vídeo do grupo B" poster={motionPoster} src={motionVideo} />
            <StandaloneSample />
          </div>
        </CardBody>
      </Card>
    </ThemeScope>
  );
}
