import glossaryData from "../glossary/terms.json";

export const glossaryCategories = glossaryData.categories;
export const glossaryTerms = glossaryData.terms;
export const designLanguages = glossaryData.designLanguages;

export function getTermById(id) {
  return glossaryTerms.find((item) => item.id === id) ?? null;
}

export function getLanguageById(id) {
  return designLanguages.find((item) => item.id === id) ?? null;
}
