// Pricing maths for the public calculator at /pricing-calculator/.
// Pure functions only. Money is in rupees, percentages are whole numbers (15 = 15%).
// Costs are entered without GST (a GST-registered maker claims it back).

export type PricingInput = {
  // product
  unitsPerMonth: number;
  packSize: number; // printed quantity, e.g. 1 (L) or 200 (g)
  netKg: number; // weight of product inside one pack
  // material
  rawPricePerKg: number;
  yieldPct: number; // finished kg from 100 kg of raw material
  wastePct: number;
  byProductPct: number; // by-product kg from 100 kg of raw material
  byProductPricePerKg: number;
  otherIngredients: number; // per pack
  // per pack
  primaryPack: number;
  outerPack: number;
  processing: number;
  inwardFreight: number;
  // monthly
  productionWages: number;
  salaries: number;
  rent: number;
  storage: number;
  testing: number;
  otherMonthly: number;
  // yearly and one-time
  yearlyCompliance: number;
  machineCost: number;
  machineYears: number;
  rndCost: number;
  brandingCost: number;
  spreadMonths: number;
  // money blocked
  interestPct: number; // per year
  stockDays: number;
  creditDays: number;
  // selling
  deliveryPerOrder: number;
  deliveryCollected: number;
  fixedFeePerOrder: number;
  packsPerOrder: number;
  marketingPct: number;
  returnsPct: number;
  gatewayPct: number;
  commissionPct: number;
  retailerPct: number; // markup on what the shop pays
  distributorPct: number; // markup on what the distributor pays
  discountPct: number; // planned discount off MRP
  gstPct: number;
  profitPct: number; // net profit as % of the maker's sales before GST
};

export type CostLine = { label: string; value: number };

export type PricingResult = {
  material: number;
  direct: number;
  monthlyFixed: number;
  overheadPerPack: number;
  moneyCost: number;
  costPerPack: number; // C
  perPackSelling: number; // F
  sellingShare: number; // S, as a fraction of R
  netPrice: number; // R: what the maker collects before GST
  sellingPrice: number; // what the buyer pays
  mrp: number; // rounded up to a whole rupee
  breakEvenMrp: number;
  unitSalePrice: number; // MRP per 1 unit of pack size
  profitPerPack: number; // at the rounded MRP
  profitMarginPct: number; // at the rounded MRP
  monthlyProfit: number;
  breakEvenPacks: number | null; // null when each pack loses money
  lines: CostLine[]; // where the selling price goes, adds up to sellingPrice
};

const n = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

function costs(i: PricingInput) {
  const units = Math.max(n(i.unitsPerMonth), 1);
  const keep = 1 - Math.min(n(i.wastePct), 90) / 100;
  // Drinks add water, so 100 kg of ingredients can make far more than 100 kg.
  const yieldShare = Math.max(n(i.yieldPct), 1) / 100;
  const rawKg = n(i.netKg) / (yieldShare * keep);
  const rawCost = rawKg * n(i.rawPricePerKg);
  const byCredit = rawKg * (n(i.byProductPct) / 100) * n(i.byProductPricePerKg);
  const material = rawCost - byCredit + n(i.otherIngredients) / keep;
  const packaging = (n(i.primaryPack) + n(i.outerPack)) / keep;
  const making = n(i.processing) + n(i.inwardFreight);
  const direct = material + packaging + making;

  const spread = Math.max(n(i.spreadMonths), 1);
  const machineMonthly = n(i.machineCost) / (Math.max(n(i.machineYears), 1) * 12);
  const groups = {
    factory: (n(i.productionWages) + n(i.rent) + n(i.testing) + machineMonthly) / units,
    storage: n(i.storage) / units,
    office: (n(i.salaries) + n(i.otherMonthly) + n(i.yearlyCompliance) / 12) / units,
    research: n(i.rndCost) / spread / units,
    branding: n(i.brandingCost) / spread / units,
  };
  const overheadPerPack = Object.values(groups).reduce((a, b) => a + b, 0);
  const moneyCost =
    direct * (n(i.interestPct) / 100) * ((n(i.stockDays) + n(i.creditDays)) / 365);

  const orderPacks = Math.max(n(i.packsPerOrder), 1);
  const perPackSelling =
    (n(i.deliveryPerOrder) + n(i.fixedFeePerOrder) - n(i.deliveryCollected)) / orderPacks;

  // Gateway and marketplace commission are charged on the GST-inclusive price,
  // so as a share of the pre-GST price they are (1 + GST) times bigger.
  const gst = n(i.gstPct) / 100;
  const chain = (1 + n(i.retailerPct) / 100) * (1 + n(i.distributorPct) / 100);
  const onBuyerPrice = ((n(i.gatewayPct) + n(i.commissionPct)) / 100) * (1 + gst) * chain;
  const marketing = n(i.marketingPct) / 100;
  const returns = n(i.returnsPct) / 100;

  return {
    units,
    gst,
    chain,
    material,
    packaging,
    making,
    direct,
    groups,
    overheadPerPack,
    moneyCost,
    costPerPack: direct + overheadPerPack + moneyCost,
    perPackSelling,
    marketing,
    returns,
    fees: onBuyerPrice,
    sellingShare: marketing + returns + onBuyerPrice,
    monthlyFixed: overheadPerPack * units,
    discount: Math.min(n(i.discountPct), 90) / 100,
  };
}

/** Returns null when the selling percentages and profit leave nothing to cover costs. */
export function price(i: PricingInput): PricingResult | null {
  const c = costs(i);
  const profit = Math.min(n(i.profitPct), 99) / 100;
  const room = 1 - c.sellingShare - profit;
  if (room <= 0.001) return null;

  const base = c.costPerPack + c.perPackSelling;
  const netPrice = Math.max(base / room, 0);
  const toBuyer = c.chain * (1 + c.gst);
  const exactMrp = (netPrice * toBuyer) / (1 - c.discount);
  // toFixed first, so 459.0000001 stays 459.
  const mrp = Math.ceil(Number(exactMrp.toFixed(6)));
  const actual = atMrp(i, mrp);

  const sellingPrice = netPrice * toBuyer;
  const r = netPrice;
  const retail = n(i.retailerPct) / 100;
  const dist = n(i.distributorPct) / 100;
  const lines: CostLine[] = [
    { label: 'Raw material', value: c.material },
    { label: 'Packaging', value: c.packaging },
    { label: 'Processing and inward freight', value: c.making },
    { label: 'Factory wages, rent, testing, machines', value: c.groups.factory },
    { label: 'Storage', value: c.groups.storage },
    { label: 'Office, salaries, licences', value: c.groups.office },
    { label: 'Research and development', value: c.groups.research },
    { label: 'Branding and design', value: c.groups.branding },
    { label: 'Interest on money blocked', value: c.moneyCost },
    { label: 'Delivery and order fees', value: c.perPackSelling },
    { label: 'Marketing and ads', value: c.marketing * r },
    { label: 'Returns and breakage', value: c.returns * r },
    { label: 'Payment and marketplace fees', value: c.fees * r },
    { label: 'Your profit', value: profit * r },
    { label: 'Distributor margin', value: r * dist },
    { label: 'Shop margin', value: r * (1 + dist) * retail },
    { label: 'GST', value: sellingPrice - sellingPrice / (1 + c.gst) },
  ];

  const b0 = 1 - c.sellingShare;
  const breakEvenMrp = (Math.max(base / b0, 0) * toBuyer) / (1 - c.discount);

  return {
    material: c.material,
    direct: c.direct,
    monthlyFixed: c.monthlyFixed,
    overheadPerPack: c.overheadPerPack,
    moneyCost: c.moneyCost,
    costPerPack: c.costPerPack,
    perPackSelling: c.perPackSelling,
    sellingShare: c.sellingShare,
    netPrice,
    sellingPrice,
    mrp,
    breakEvenMrp,
    unitSalePrice: n(i.packSize) ? mrp / i.packSize : 0,
    profitPerPack: actual.profitPerPack,
    profitMarginPct: actual.marginPct,
    monthlyProfit: actual.profitPerPack * c.units,
    breakEvenPacks: actual.breakEvenPacks,
    lines,
  };
}

/** The reverse question: what is left if the pack carries this MRP? */
export function atMrp(i: PricingInput, mrp: number) {
  const c = costs(i);
  const netPrice = (n(mrp) * (1 - c.discount)) / (c.chain * (1 + c.gst));
  const profitPerPack = netPrice * (1 - c.sellingShare) - c.costPerPack - c.perPackSelling;
  const contribution =
    netPrice * (1 - c.sellingShare) - c.direct - c.moneyCost - c.perPackSelling;
  return {
    netPrice,
    profitPerPack,
    marginPct: netPrice > 0 ? (profitPerPack / netPrice) * 100 : 0,
    breakEvenPacks: contribution > 0 ? Math.ceil(c.monthlyFixed / contribution) : null,
  };
}

/* ── Starting examples. Made-up round numbers, not any company's real costs. ── */

export type ChannelId = 'own' | 'marketplace' | 'shop' | 'distributor' | 'quick';

type ChannelFields = Pick<
  PricingInput,
  | 'deliveryPerOrder'
  | 'deliveryCollected'
  | 'fixedFeePerOrder'
  | 'packsPerOrder'
  | 'marketingPct'
  | 'returnsPct'
  | 'gatewayPct'
  | 'commissionPct'
  | 'retailerPct'
  | 'distributorPct'
  | 'creditDays'
>;

export const channels: Array<{ id: ChannelId; name: string; note: string; values: ChannelFields }> = [
  {
    id: 'own',
    name: 'Own website',
    note: 'You ship to the buyer and pay a payment gateway.',
    values: { deliveryPerOrder: 140, deliveryCollected: 50, fixedFeePerOrder: 0, packsPerOrder: 3, marketingPct: 15, returnsPct: 2, gatewayPct: 2, commissionPct: 0, retailerPct: 0, distributorPct: 0, creditDays: 3 },
  },
  {
    id: 'marketplace',
    name: 'Amazon or Flipkart',
    note: 'Grocery referral fee can be 0% under ₹1,000, but delivery and closing fees still apply.',
    values: { deliveryPerOrder: 112, deliveryCollected: 0, fixedFeePerOrder: 23, packsPerOrder: 1, marketingPct: 10, returnsPct: 4, gatewayPct: 0, commissionPct: 0, retailerPct: 0, distributorPct: 0, creditDays: 14 },
  },
  {
    id: 'shop',
    name: 'Direct to shops',
    note: 'You deliver cases to the shop. The shop keeps its margin.',
    values: { deliveryPerOrder: 250, deliveryCollected: 0, fixedFeePerOrder: 0, packsPerOrder: 24, marketingPct: 4, returnsPct: 2, gatewayPct: 0, commissionPct: 0, retailerPct: 15, distributorPct: 0, creditDays: 21 },
  },
  {
    id: 'distributor',
    name: 'Through a distributor',
    note: 'The distributor and the shop each keep a margin.',
    values: { deliveryPerOrder: 900, deliveryCollected: 0, fixedFeePerOrder: 0, packsPerOrder: 200, marketingPct: 6, returnsPct: 2, gatewayPct: 0, commissionPct: 0, retailerPct: 15, distributorPct: 6, creditDays: 30 },
  },
  {
    id: 'quick',
    name: 'Quick commerce',
    note: 'The app buys at a margin. Terms are private, so replace 40% with your own offer.',
    values: { deliveryPerOrder: 400, deliveryCollected: 0, fixedFeePerOrder: 0, packsPerOrder: 48, marketingPct: 10, returnsPct: 2, gatewayPct: 0, commissionPct: 0, retailerPct: 40, distributorPct: 0, creditDays: 45 },
  },
];

const shared = {
  discountPct: 0,
  gstPct: 5,
  profitPct: 10,
  interestPct: 14,
  spreadMonths: 36,
  machineYears: 7,
};

export type ProductPreset = {
  id: string;
  name: string;
  packUnit: 'L' | 'ml' | 'g' | 'kg';
  values: Omit<PricingInput, keyof ChannelFields>;
};

export const products: ProductPreset[] = [
  {
    id: 'biscuit',
    name: 'Biscuits or cookies, 200 g',
    packUnit: 'g',
    values: { ...shared, unitsPerMonth: 20000, packSize: 200, netKg: 0.2, rawPricePerKg: 110, yieldPct: 90, wastePct: 3, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 4, primaryPack: 6, outerPack: 3, processing: 3, inwardFreight: 1, productionWages: 150000, salaries: 150000, rent: 60000, storage: 35000, testing: 10000, otherMonthly: 30000, yearlyCompliance: 90000, machineCost: 2500000, rndCost: 200000, brandingCost: 400000, stockDays: 30 },
  },
  {
    id: 'snack',
    name: 'Namkeen or roasted snack, 200 g',
    packUnit: 'g',
    values: { ...shared, unitsPerMonth: 10000, packSize: 200, netKg: 0.2, rawPricePerKg: 180, yieldPct: 92, wastePct: 3, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 3, primaryPack: 7, outerPack: 2, processing: 3, inwardFreight: 1, productionWages: 60000, salaries: 80000, rent: 40000, storage: 20000, testing: 8000, otherMonthly: 15000, yearlyCompliance: 60000, machineCost: 900000, rndCost: 120000, brandingCost: 250000, stockDays: 30 },
  },
  {
    id: 'spice',
    name: 'Spice powder, 100 g',
    packUnit: 'g',
    values: { ...shared, unitsPerMonth: 10000, packSize: 100, netKg: 0.1, rawPricePerKg: 300, yieldPct: 97, wastePct: 2, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 0, primaryPack: 5, outerPack: 1.5, processing: 1, inwardFreight: 0.5, productionWages: 60000, salaries: 80000, rent: 40000, storage: 20000, testing: 8000, otherMonthly: 15000, yearlyCompliance: 60000, machineCost: 600000, rndCost: 30000, brandingCost: 250000, stockDays: 60 },
  },
  {
    id: 'drink',
    name: 'Fruit drink, 750 ml',
    packUnit: 'ml',
    values: { ...shared, unitsPerMonth: 30000, packSize: 750, netKg: 0.78, rawPricePerKg: 90, yieldPct: 450, wastePct: 2, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 0, primaryPack: 11, outerPack: 2, processing: 3, inwardFreight: 1, productionWages: 150000, salaries: 150000, rent: 60000, storage: 35000, testing: 10000, otherMonthly: 30000, yearlyCompliance: 90000, machineCost: 4000000, rndCost: 300000, brandingCost: 400000, stockDays: 30 },
  },
  {
    id: 'sauce',
    name: 'Sauce, jam or pickle jar, 500 g',
    packUnit: 'g',
    values: { ...shared, unitsPerMonth: 8000, packSize: 500, netKg: 0.5, rawPricePerKg: 80, yieldPct: 85, wastePct: 3, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 3, primaryPack: 16, outerPack: 4, processing: 3, inwardFreight: 2, productionWages: 60000, salaries: 80000, rent: 40000, storage: 20000, testing: 8000, otherMonthly: 15000, yearlyCompliance: 60000, machineCost: 900000, rndCost: 100000, brandingCost: 250000, stockDays: 45 },
  },
  {
    id: 'staple',
    name: 'Packed flour, pulse or grain, 1 kg',
    packUnit: 'kg',
    values: { ...shared, unitsPerMonth: 8000, packSize: 1, netKg: 1, rawPricePerKg: 100, yieldPct: 96, wastePct: 1, byProductPct: 0, byProductPricePerKg: 0, otherIngredients: 0, primaryPack: 6, outerPack: 2, processing: 3, inwardFreight: 2, productionWages: 45000, salaries: 80000, rent: 40000, storage: 20000, testing: 8000, otherMonthly: 15000, yearlyCompliance: 60000, machineCost: 400000, rndCost: 0, brandingCost: 200000, stockDays: 30 },
  },
  {
    id: 'oil',
    name: 'Edible oil, 1 L',
    packUnit: 'L',
    values: { ...shared, unitsPerMonth: 5000, packSize: 1, netKg: 0.91, rawPricePerKg: 70, yieldPct: 32, wastePct: 2, byProductPct: 65, byProductPricePerKg: 22, otherIngredients: 0, primaryPack: 18, outerPack: 6, processing: 4, inwardFreight: 3, productionWages: 60000, salaries: 80000, rent: 40000, storage: 20000, testing: 8000, otherMonthly: 15000, yearlyCompliance: 60000, machineCost: 900000, rndCost: 50000, brandingCost: 250000, stockDays: 45 },
  },
];

export function exampleInput(productId = 'biscuit', channelId: ChannelId = 'distributor'): PricingInput {
  const product = products.find((p) => p.id === productId) ?? products[0]!;
  const channel = channels.find((c) => c.id === channelId) ?? channels[0]!;
  return { ...product.values, ...channel.values };
}
