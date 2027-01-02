/** Some stores typed their city in capitals: "CEDAR RAPIDS" is shown as "Cedar Rapids". */
export function cityName(city: string): string {
  const name = city?.trim() ?? "";
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}
