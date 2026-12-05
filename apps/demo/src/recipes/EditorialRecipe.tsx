import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardBody, Section, SectionHeading } from "uiux-base";
import { MediaViewer, type MediaViewerItem } from "uiux-base/media";
import "uiux-base/media.css";
import portrait from "../patterns/media/assets/formas-retrato.webp?no-inline";
import landscape from "../patterns/media/assets/grade-paisagem.webp?no-inline";
import { RecipeAppearance, recipeLinkClass } from "./RecipeAppearance";

const references: readonly MediaViewerItem[] = [
  { id: "landscape", src: landscape, alt: "Composição horizontal em três blocos", dimensions: { width: 480, height: 270 }, ratio: 16 / 9 },
  { id: "portrait", src: portrait, alt: "Composição vertical com painéis em tons quentes e frios", dimensions: { width: 300, height: 420 }, ratio: 16 / 9 }
];

export function EditorialRecipe() {
  const heading = useId();
  const reading = "editorial-criteria";
  const gallery = "editorial-gallery";
  const [index, setIndex] = useState(0);

  return (
    <RecipeAppearance>
      <article aria-labelledby={heading} className="grid min-w-0 gap-4">
        <SectionHeading description="Uma leitura comparativa de proporção, cor e estrutura." headingId={heading} title="Guia de amostras" />
        <nav aria-label="Índice do guia" className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
          <a className={recipeLinkClass} href={`#${reading}`}>Critérios de leitura</a>
          <a className={recipeLinkClass} href={`#${gallery}`}>Galeria de referências</a>
        </nav>
        <Section aria-labelledby={reading} className="grid min-w-0 gap-3">
          <SectionHeading headingId={reading} headingLevel={3} title="Critérios de leitura" />
          <p className="m-0 max-w-prose text-sm leading-6 text-[var(--ui-text-body)]">
            Compare a imagem inteira antes de definir o recorte. Observe o que se perde nas bordas e quais elementos mantêm a leitura quando a tela fica estreita.
          </p>
          <ul className="m-0 grid max-w-prose list-disc gap-1 ps-5 text-sm leading-6 text-[var(--ui-text-body)]">
            <li>Reserve o espaço da imagem usando suas dimensões.</li>
            <li>Descreva a informação visual no texto alternativo.</li>
            <li>Use a área restante para texto e controles que acompanham a leitura.</li>
          </ul>
        </Section>
        <Section aria-labelledby={gallery} className="grid min-w-0 gap-3">
          <SectionHeading headingId={gallery} headingLevel={3} title="Galeria de referências" />
          <Card as="div">
            <CardBody>
              <MediaViewer index={index} items={references} label="Referências visuais" onIndexChange={setIndex} prefetchNext />
            </CardBody>
          </Card>
          <Link className={`${recipeLinkClass} justify-self-start`} to="/patterns/media">Abrir laboratório de mídia</Link>
        </Section>
      </article>
    </RecipeAppearance>
  );
}
