/**
 * Detects if a form field is sensitive based on its attributes.
 * Highly pure function suitable for unit tests.
 * 
 * @param name The element's name attribute.
 * @param id The element's id attribute.
 * @param autocomplete The element's autocomplete attribute.
 * @param testId The element's test data attribute (e.g. data-testid).
 * @returns true if the field is considered sensitive.
 */
export function isSensitiveField(
  name: string,
  id?: string,
  autocomplete?: string,
  testId?: string
): boolean {
  const sensitiveKeywords = [
    'password',
    'pass',
    'secret',
    'token',
    'cvv',
    'cvc',
    'cardnumber',
    'creditcard',
    'ssn',
    'pin',
  ];

  const checkVal = (val?: string) => {
    if (!val) return false;
    const lower = val.toLowerCase();
    return sensitiveKeywords.some((kw) => lower.includes(kw));
  };

  return (
    checkVal(name) ||
    checkVal(id) ||
    checkVal(autocomplete) ||
    checkVal(testId)
  );
}
