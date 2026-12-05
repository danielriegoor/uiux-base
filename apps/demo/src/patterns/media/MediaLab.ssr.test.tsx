// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { MediaLab } from "./MediaLab";

it("renderiza o poster, as dimensões e a ação inicial sem carregar vídeo no servidor", () => {
  const markup = renderToStaticMarkup(<MediaLab />);
  const videos = markup.match(/<video\b[^>]*>[\s\S]*?<\/video>/g) ?? [];
  expect(videos).toHaveLength(3);
  for (const video of videos) {
    expect(video).toMatch(/poster="[^"]*formas-em-movimento-poster/);
    expect(video).toContain('width="320"');
    expect(video).toContain('height="180"');
    expect(video).not.toMatch(/\ssrc=|<source\b/);
  }
  expect(markup).toContain(">Reproduzir vídeo</button>");
  expect(markup).toContain(">Reproduzir vídeo independente</button>");
});
