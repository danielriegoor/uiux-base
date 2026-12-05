import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { MediaFrame } from "./MediaFrame";

const sampleImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 80'%3E%3Crect width='120' height='80' fill='teal'/%3E%3C/svg%3E";

describe("MediaFrame", () => {
  it("reserva espaço pela dimensão intrínseca e oferece alt na imagem padrão", () => {
    const frameRef = createRef<HTMLDivElement>();

    render(
      <MediaFrame
        alt="Cartão de amostra"
        className="catalog-cover"
        dimensions={{ width: 120, height: 80 }}
        imageProps={{ loading: "lazy" }}
        ref={frameRef}
        src={sampleImage}
      />
    );

    const image = screen.getByRole("img", { name: "Cartão de amostra" });
    expect(image).toHaveAttribute("src", sampleImage);
    expect(image).toHaveAttribute("width", "120");
    expect(image).toHaveAttribute("height", "80");
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image).toHaveStyle({ objectFit: "contain", objectPosition: "center" });
    expect(frameRef.current).toHaveStyle({ aspectRatio: "1.5" });
    expect(frameRef.current).toContainElement(image);
    expect(frameRef.current).toHaveClass("catalog-cover");
  });

  it("aceita renderizador externo com enquadramento sem perder dimensões da imagem", () => {
    const frameRef = createRef<HTMLDivElement>();

    render(
      <MediaFrame
        alt="Recorte panorâmico"
        dimensions={{ width: 120, height: 80 }}
        fit="cover"
        imageProps={{ decoding: "async" }}
        position="20% 70%"
        ratio={2}
        ref={frameRef}
        renderImage={(image) => <img {...image} data-renderer="custom" />}
        src={sampleImage}
      />
    );

    const image = screen.getByRole("img", { name: "Recorte panorâmico" });
    expect(image).toHaveAttribute("data-renderer", "custom");
    expect(image).toHaveAttribute("src", sampleImage);
    expect(image).toHaveAttribute("width", "120");
    expect(image).toHaveAttribute("height", "80");
    expect(image).toHaveAttribute("decoding", "async");
    expect(image).toHaveStyle({ objectFit: "cover", objectPosition: "20% 70%" });
    expect(frameRef.current).toHaveStyle({ aspectRatio: "2" });
  });

  it("usa dimensões válidas ou um quadrado quando a proporção fornecida é inválida", () => {
    const frameRef = createRef<HTMLDivElement>();
    const { rerender } = render(
      <MediaFrame alt="" dimensions={{ width: 120, height: 80 }} ratio={0} ref={frameRef} src={sampleImage} />
    );

    expect(frameRef.current).toHaveStyle({ aspectRatio: "1.5" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    rerender(<MediaFrame alt="" dimensions={{ width: -120, height: 80 }} ratio={Infinity} ref={frameRef} src={sampleImage} />);
    expect(frameRef.current).toHaveStyle({ aspectRatio: "1" });
    expect(frameRef.current?.querySelector("img")).not.toHaveAttribute("width");
    expect(frameRef.current?.querySelector("img")).not.toHaveAttribute("height");
  });
});
