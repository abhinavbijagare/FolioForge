import { emptyContent } from "@/features/templates/meta";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";

export const DESIGN_FOR = (id: TemplateId): PortfolioDesign => structuredClone(TEMPLATE_DESIGNS[id]);

/** A blank portfolio pre-filled with the account's name/email so the editor never starts empty. */
export function emptyDesignedPortfolio(templateId: TemplateId, name: string, email: string): { content: PortfolioContent; design: PortfolioDesign } {
  const content = emptyContent(templateId);
  content.personal.fullName = name;
  content.personal.email = email;
  content.hero.headline = name ? `Hi, I'm ${name}` : "Your name here";
  return { content, design: DESIGN_FOR(templateId) };
}
