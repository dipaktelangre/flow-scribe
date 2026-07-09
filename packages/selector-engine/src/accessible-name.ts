/**
 * Resolves the computed accessibility name for a given DOM element.
 * Follows the ARIA accessible name hierarchy.
 * 
 * @param element The target DOM element.
 * @returns The computed accessibility name text, or undefined if none is found.
 */
export function getAccessibleName(element: Element): string | undefined {
  if (!(element instanceof HTMLElement)) return undefined;

  // 1. Check aria-labelledby mapping
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) {
    const ids = labelledBy.split(/\s+/);
    const labels = ids
      .map((id) => document.getElementById(id)?.textContent?.trim())
      .filter((text): text is string => !!text);
    if (labels.length > 0) {
      return labels.join(' ');
    }
  }

  // 2. Check aria-label attribute
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.trim()) {
    return ariaLabel.trim();
  }

  // 3. Fallback attributes for form controls / media
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    // Check associated labels
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label && label.textContent) {
        return label.textContent.trim();
      }
    }
    const parentLabel = element.closest('label');
    if (parentLabel && parentLabel.textContent) {
      return parentLabel.textContent.trim();
    }
    // Check placeholder
    const placeholder = element.getAttribute('placeholder');
    if (placeholder && placeholder.trim()) {
      return placeholder.trim();
    }
  }

  if (element instanceof HTMLImageElement) {
    const alt = element.getAttribute('alt');
    if (alt && alt.trim()) {
      return alt.trim();
    }
  }

  // 4. Fallback to stable inner text content
  const textContent = element.textContent?.trim();
  if (textContent) {
    // Limit length to avoid massive block text names
    return textContent.slice(0, 100);
  }

  return undefined;
}
