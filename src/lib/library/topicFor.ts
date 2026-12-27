/** Which topic a product or journal entry belongs to, from its name. */
export function topicFor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('mustard') || n.includes('sarso')) return 'mustard-oil';
  if (n.includes('atta') || n.includes('wheat')) return 'atta';
  if (n.includes('makhana')) return 'makhana';
  if (/dal|rajma|pulse|moong|masoor|urad|chana|lobiya|peas|matar|soyabean/.test(n)) return 'dals';
  if (/khand|jaggery|gur\b/.test(n)) return 'sweeteners';
  if (/ghee|honey/.test(n)) return 'ghee-honey';
  if (/pickle|achaar|achar/.test(n)) return 'pickles';
  if (/turmeric|haldi|chilli|mirch|coriander|dhania|spice/.test(n)) return 'spices';
  if (/groundnut|sesame|coconut|organic/.test(n)) return 'other-oils';
  return 'mustard-oil';
}
