"use client";

import { useEffect, useRef, useState } from "react";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";

/** Renders the real portfolio renderer at a fixed virtual width, scaled to fit its container (a non-interactive thumbnail). */
export function ScaledPreview({
  content,
  design,
  templateId,
  virtualWidth = 1200,
  aspect = 0.68,
}: {
  content: PortfolioContent;
  design: PortfolioDesign;
  templateId: TemplateId;
  virtualWidth?: number;
  aspect?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / virtualWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [virtualWidth]);
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ aspectRatio: `1 / ${aspect}` }} aria-hidden>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ width: virtualWidth, height: virtualWidth * aspect, transform: `scale(${scale})` }} inert>
        <div className="h-full overflow-hidden">
          <PortfolioView content={content} design={design} templateId={templateId} />
        </div>
      </div>
    </div>
  );
}
