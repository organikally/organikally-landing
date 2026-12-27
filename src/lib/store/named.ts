/**
 * The store server still spells the brand with one L in some product and Club texts. Show
 * it as Organikally. Web and email addresses are lower case, so they are left alone. Remove
 * this once the server's own texts are corrected.
 */
export function named<T>(body: T): T {
  return JSON.parse(JSON.stringify(body).replaceAll('Organikaly', 'Organikally')) as T;
}
