// Turns a written ingredient line into what a tile shows: how much, of what, and which drawing.

const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔]|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔])`;
const UNIT = String.raw`(?:cups?|tbsp|tsp|tablespoons?|teaspoons?|kg|g|ml|l|litres?|pinch(?:es)?|inch(?:es)?|sprigs?|small piece|pieces?)`;
const AMOUNT = new RegExp(
  String.raw`^((?:about |a little over )?${NUMBER}(?:\s*(?:–|-|to|or)\s*${NUMBER})?(?:[\s-]*${UNIT}\b)?)\s*(\([^)]*\))?\s*(?:of )?(.+)$`,
  'i',
);

export type Ingredient = {
  /** "2 tbsp", or null when the line has none, such as "Salt to taste". */
  amount: string | null;
  name: string;
  /** What to do with it, or how much it weighs: "rinsed", "about 400 g". */
  note: string | null;
  /** Named as our own product in the recipe. */
  ours: boolean;
};

const FRACTIONS: Record<string, string> = {
  '1/2': '½',
  '1/4': '¼',
  '3/4': '¾',
  '1/3': '⅓',
  '2/3': '⅔',
};

/** "1 1/2 teaspoons" → "1½ tsp", so amounts read the same in every recipe. */
const tidyAmount = (s: string) =>
  s
    .replace(
      /(\d )?(\d\/\d)/g,
      (_, whole: string | undefined, part: string) =>
        `${whole?.trim() ?? ''}${FRACTIONS[part] ?? part}`,
    )
    .replace(/tablespoons?/i, 'tbsp')
    .replace(/teaspoons?/i, 'tsp');

export function readIngredient(line: string): Ingredient {
  const ours = /organikall?y/i.test(line);
  const text = line.replace(/organikall?y\s+/gi, '').trim();
  const m = text.match(AMOUNT);
  const amount = m ? tidyAmount(m[1]!.trim()) : null;
  let rest = (m ? m[3]! : text).trim();
  const notes = m?.[2] ? [m[2].slice(1, -1)] : [];
  // "atta (about 240 g)": the weight is a note. "Toor (Arhar) Dal" is a name and stays.
  rest = rest.replace(/\s*\(([^)]*)\)/, (all, inside: string) => {
    if (!/about|optional|little|,/.test(inside)) return all;
    notes.push(inside);
    return '';
  });
  // "cumin seeds, crushed": the thing first, the preparation under it.
  const comma = rest.search(/,\s/);
  if (comma > 0) {
    notes.push(rest.slice(comma + 1).trim());
    rest = rest.slice(0, comma);
  }
  return {
    amount,
    name: rest.charAt(0).toUpperCase() + rest.slice(1),
    note: notes.length ? notes.join(', ') : null,
    ours,
  };
}

/** First match wins, so the more exact names come first. */
const DRAWINGS: [RegExp, string][] = [
  [/toothpick|string/, ''],
  [/pickle|achaar|achar/, 'pickle'],
  [/banana leaf/, 'banana-leaf'],
  [/curry leaves|bay lea/, 'leaves'],
  [/saag|sarson \(|palak|spinach|bathua|greens/, 'greens'],
  [/dr(?:y|ied) red chill/, 'dried-chilli'],
  [/red chill\w* .*powder|chill[iy]\w* powder|lal mirch|paprika/, 'chilli-powder'],
  [/green chill|chilli(?:es)?\b/, 'green-chilli'],
  [/turmeric|haldi/, 'haldi'],
  [
    /coriander \(dhania\)|coriander powder|garam masala|amchur|\bhing\b|asafoetida|kasuri|chaat masala|cumin powder|roasted cumin/,
    'masala',
  ],
  [/cumin|fennel|ajwain/, 'cumin'],
  [/mustard seeds|fenugreek seeds/, 'mustard-seeds'],
  [/garlic/, 'garlic'],
  [/cardamom|cinnamon|cloves?$|^cloves|pepper|nigella|kalonji/, 'whole-spices'],
  [/ginger/, 'ginger'],
  [/coriander/, 'coriander'],
  [/baking/, 'baking-powder'],
  [/urad/, 'urad'],
  [/rajma/, 'rajma'],
  [/\bdal\b/, 'dal'],
  [/\boil\b/, 'oil'],
  [/peanut/, 'peanuts'],
  [/\broti/, 'roti'],
  [/atta|flour|sooji|suji|semolina|rava/, 'atta'],
  [/butter/, 'butter'],
  [/ghee/, 'ghee'],
  [/jaggery|\bgur\b/, 'jaggery'],
  [/sugar/, 'sugar'],
  [/salt|namak/, 'salt'],
  [/makhana/, 'makhana'],
  [/mango/, 'mango'],
  [/chicken/, 'chicken'],
  [/mutton/, 'mutton'],
  [/fish/, 'fish'],
  [/beetroot/, 'beetroot'],
  [/carrot|cauliflower|turnip/, 'vegetables'],
  [/coconut/, 'coconut'],
  [/almond|cashew|(?:chopped|mixed) nuts/, 'nuts'],
  [/potato/, 'potato'],
  [/tomato/, 'tomato'],
  [/onion/, 'onion'],
  [/cucumber/, 'cucumber'],
  [/lemon/, 'lemon'],
  [/curd/, 'curd'],
  [/milk|cream/, 'milk'],
  [/water/, 'water'],
];

/** The drawing for an ingredient, or null when we have none that is true to it. */
export function drawingFor(name: string): string | null {
  const n = name.toLowerCase();
  const hit = DRAWINGS.find(([re]) => re.test(n));
  return hit?.[1] ? `/media/recipes/items/${hit[1]}.webp` : null;
}
