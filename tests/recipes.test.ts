import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { drawingFor, readIngredient } from '../src/lib/recipes/ingredients.ts';
import { cardTitle, kindOf } from '../src/lib/recipes/kinds.ts';
import { clock, stepTime, stepTimeLabel, timeLabel } from '../src/lib/recipes/time.ts';

test('an ingredient line splits into amount, name and note', () => {
  const read = (s: string) => {
    const { amount, name, note } = readIngredient(s);
    return [amount, name, note];
  };
  assert.deepEqual(read('½ tsp cumin seeds'), ['½ tsp', 'Cumin seeds', null]);
  assert.deepEqual(read('2½ cups hot water'), ['2½ cups', 'Hot water', null]);
  assert.deepEqual(read('2–3 tbsp mustard oil'), ['2–3 tbsp', 'Mustard oil', null]);
  assert.deepEqual(read('1 1/2 teaspoons salt'), ['1½ tsp', 'Salt', null]);
  assert.deepEqual(read('2 cups (about 400 g) rajma, soaked 8 to 10 hours'), [
    '2 cups',
    'Rajma',
    'about 400 g, soaked 8 to 10 hours',
  ]);
  assert.deepEqual(read('4 medium potatoes, boiled, peeled and cubed'), [
    '4',
    'Medium potatoes',
    'boiled, peeled and cubed',
  ]);
  assert.deepEqual(read('250 g whole wheat atta'), ['250 g', 'Whole wheat atta', null]);
  assert.deepEqual(read('1 green chilli, minced'), ['1', 'Green chilli', 'minced']);
  assert.deepEqual(read('Salt to taste'), [null, 'Salt to taste', null]);
  assert.deepEqual(read('2 cups chakki atta (about 240 g)'), [
    '2 cups',
    'Chakki atta',
    'about 240 g',
  ]);
  assert.deepEqual(read('500 g firm fish (bhetki, rohu or pomfret), 4 pieces'), [
    '500 g',
    'Firm fish',
    'bhetki, rohu or pomfret, 4 pieces',
  ]);
  assert.deepEqual(read('2 garlic cloves'), ['2', 'Garlic cloves', null]);
});

test('our own products are marked, and lose the brand from the name', () => {
  const i = readIngredient('1 cup Organikally Organic Toor (Arhar) Dal, rinsed');
  assert.equal(i.ours, true);
  assert.equal(i.name, 'Organic Toor (Arhar) Dal');
  assert.equal(i.note, 'rinsed');
});

test('drawings match the ingredient, not a word inside it', () => {
  const pic = (s: string) => drawingFor(s)?.match(/items\/(.+)\.webp/)?.[1] ?? null;
  assert.equal(pic('Mustard oil'), 'oil');
  assert.equal(pic('Mustard seeds'), 'mustard-seeds');
  assert.equal(pic('Organic Red Chilli (Lal Mirch) Powder'), 'chilli-powder');
  assert.equal(pic('Dried red chillies'), 'dried-chilli');
  assert.equal(pic('Green chillies'), 'green-chilli');
  assert.equal(pic('Organic Coriander (Dhania) Powder'), 'masala');
  assert.equal(pic('Fresh coriander'), 'coriander');
  assert.equal(pic('Garlic cloves'), 'garlic');
  assert.equal(pic('Cloves'), 'whole-spices');
  assert.equal(pic('Ghee for brushing'), 'ghee');
  assert.equal(pic('Ghee or white butter'), 'butter');
  assert.equal(pic('Kitchen string or toothpicks'), null);
  // The same thing under another name.
  assert.equal(pic('Paprika'), 'chilli-powder');
  assert.equal(pic('Kalonji'), 'whole-spices');
  assert.equal(pic('Chopped nuts'), 'nuts');
});

test('every guide recipe reads cleanly and nearly every ingredient has a drawing that exists', () => {
  const missing: string[] = [];
  let all = 0;
  for (const f of readdirSync('content/library')) {
    const page = JSON.parse(readFileSync(`content/library/${f}`, 'utf8'));
    for (const g of page.recipe?.ingredients ?? [])
      for (const line of g.items) {
        all += 1;
        const { name } = readIngredient(line);
        assert.ok(name.length > 1, line);
        const src = drawingFor(name);
        if (!src) missing.push(line);
        else assert.ok(existsSync(`public${src}`), src);
      }
  }
  assert.ok(all > 200);
  assert.ok(missing.length / all < 0.04, missing.join('\n'));
});

test('times in steps', () => {
  assert.deepEqual(stepTime('Cook until deep golden, 10 to 12 minutes.'), { from: 10, to: 12 });
  assert.deepEqual(stepTime('Roast for 15–18 minutes until brown'), { from: 15, to: 18 });
  assert.deepEqual(stepTime('Rest 1 hour'), { from: 60, to: 60 });
  assert.deepEqual(stepTime('Fry the paste for 1 minute, then cook about 10 minutes'), {
    from: 10,
    to: 10,
  });
  assert.equal(stepTime('Turn every few minutes'), null);
  assert.equal(stepTime('Switch off and wait 20 seconds'), null);
  assert.equal(stepTimeLabel({ from: 10, to: 12 }), '10 to 12 min');
  assert.equal(stepTimeLabel({ from: 480, to: 600 }), '8 to 10 h');
  assert.equal(timeLabel(105), '1 h 45 min');
  assert.equal(clock(75), '1:15');
});

test('courses and card titles', () => {
  assert.equal(kindOf('Dals & Curries'), 'mains');
  assert.equal(kindOf('Condiment'), 'pickles');
  assert.equal(kindOf('Sides & Salads'), 'sides');
  assert.deepEqual(cardTitle('Murgir Jhol: Bengali Chicken Curry'), {
    name: 'Murgir Jhol',
    note: 'Bengali Chicken Curry',
  });
  assert.deepEqual(cardTitle('Sarson Ka Saag Recipe (Punjabi Style)'), {
    name: 'Sarson Ka Saag',
    note: 'Punjabi Style',
  });
  assert.deepEqual(cardTitle('Rajma Without Onion Garlic'), {
    name: 'Rajma Without Onion Garlic',
    note: null,
  });
});
