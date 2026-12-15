"use client";

import type { PortfolioContent, PortfolioDesign, TemplateId } from "./types";
import { LAYOUTS } from "./layouts";
import { designToStyle } from "./theme";

export interface PortfolioViewProps {
  content: PortfolioContent;
  design: PortfolioDesign;
  templateId: TemplateId;
}

/**
 * Renders a portfolio. All text is rendered through React (escaped) and every URL passes
 * through `safeUrl`/`safeImage`, so user content can never inject scripts or raw HTML.
 */
export function PortfolioView({ content, design, templateId }: PortfolioViewProps) {
  const Layout = LAYOUTS[templateId] ?? LAYOUTS["developer-pro"];
  return (
    <div
      className="pf-root"
      data-template={templateId}
      data-nav={design.navStyle}
      data-hero={design.heroLayout}
      data-card={design.cardStyle}
      data-grid={design.projectGrid}
      data-img={design.imageStyle}
      style={designToStyle(design)}
    >
      <Layout content={content} design={design} />
    </div>
  );
}

export default PortfolioView;
