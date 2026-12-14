import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { Category } from '../models/Category';
import { Coupon } from '../models/Coupon';
import { Product } from '../models/Product';
import { slugify } from '../utils/slugify';

const categoriesData = [
  {
    name: 'Dehydrated Fruits',
    description: 'Slow-dehydrated whole fruit slices with zero added sugar, zero oil, and 100% natural crunch.',
    image: '/images/categories/dehydrated-fruits.jpg',
  },
  {
    name: 'Fruit Powders',
    description: 'Nutrient-dense cold-milled fruit powders for smoothies, baking, desserts, and infant nutrition.',
    image: '/images/categories/fruit-powders.jpg',
  },
  {
    name: 'Dehydrated Vegetables',
    description: 'Farm-fresh dehydrated vegetable slices & crisps with zero added sugar and 100% natural goodness.',
    image: '/images/categories/dehydrated-vegetables.jpg',
  },
  {
    name: 'Vegetable Powders',
    description: 'Farm-fresh kitchen essentials dehydrated and stone-milled for rich aroma and instant cooking.',
    image: '/images/categories/vegetable-powders.jpg',
  },
  {
    name: 'Herbal & Superfood Powders',
    description: 'Single-origin botanical and superfood powders crafted to preserve vibrant natural chlorophyll and antioxidants.',
    image: '/images/categories/vegetable-powders.jpg',
  },
];

const productsData = [
  // Dehydrated Fruits (250 g pouches from image 3)
  {
    name: 'Dehydrated Mango',
    category: 'Dehydrated Fruits',
    packSize: '250 g',
    price: 349,
    salePrice: 299,
    stockQuantity: 45,
    mainImage: '/images/products/dehydrated-mango.jpg',
    ingredients: '100% Sun-ripened Alphonso & Kesar Mango Slices',
    description: 'Naturally sweet, chewy-crisp mango slices gently air-dehydrated at low temperature with zero added sugar or preservatives.',
    storageInstructions: 'Store in a cool, dry place. Reseal zip pouch tightly after opening.',
    nutritionInfo: 'Per 100g: Energy 330 kcal | Vitamin A 22% DV | Dietary Fiber 6.5g',
    allergenInfo: 'Packed in a facility that handles tree fruits. 100% Vegan & Gluten-Free.',
    badges: ['100% Natural', 'No Added Sugar', 'Vegan'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Kiwi',
    category: 'Dehydrated Fruits',
    packSize: '250 g',
    price: 399,
    salePrice: 349,
    stockQuantity: 38,
    mainImage: '/images/products/dehydrated-kiwi.jpg',
    ingredients: '100% Fresh Green Kiwi Slices',
    description: 'Tangy-sweet emerald kiwi medallions bursting with Vitamin C and natural fruit enzymes. Ideal for snacking, trail mixes, and gourmet teas.',
    storageInstructions: 'Keep pouch zipped airtight away from direct sunlight.',
    nutritionInfo: 'Per 100g: Energy 310 kcal | Vitamin C 95mg | Potassium 580mg',
    allergenInfo: '100% Vegan, Gluten-Free, Zero Preservatives.',
    badges: ['Rich in Antioxidants', 'No Oil', 'Vegan'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Orange',
    category: 'Dehydrated Fruits',
    packSize: '250 g',
    price: 329,
    salePrice: 279,
    stockQuantity: 50,
    mainImage: '/images/products/dehydrated-orange.jpg',
    ingredients: '100% Nagpur Sweet Orange Wheels',
    description: 'Aromatic citrus wheels slow-dried to lock in bright zest and natural bioflavonoids. Perfect for infusions, detox water, baking, and snacking.',
    storageInstructions: 'Store in an airtight container or resealable pouch.',
    nutritionInfo: 'Per 100g: Energy 295 kcal | Vitamin C 110mg | Fiber 9.2g',
    allergenInfo: '100% Pure Citrus. No Sulphites.',
    badges: ['Zero Preservatives', 'Vitamin C Rich'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Banana',
    category: 'Dehydrated Fruits',
    packSize: '250 g',
    price: 269,
    salePrice: 229,
    stockQuantity: 60,
    mainImage: '/images/products/dehydrated-banana.jpg',
    ingredients: '100% Ripe Elaichi & Cavendish Banana Coins',
    description: 'Wholesome banana medallions dried without oil or frying—unlike deep-fried chips, every bite delivers clean potassium and natural energy.',
    storageInstructions: 'Reseal pouch after use to retain crispness.',
    nutritionInfo: 'Per 100g: Energy 346 kcal | Potassium 1150mg | Fiber 7.8g',
    allergenInfo: '100% Vegan, Gluten-Free, No Added Oil.',
    badges: ['No Oil', 'Kids Favorite', 'Vegan'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Apple',
    category: 'Dehydrated Fruits',
    packSize: '250 g',
    price: 359,
    salePrice: 309,
    stockQuantity: 42,
    mainImage: '/images/products/dehydrated-apple.jpg',
    ingredients: '100% Himalayan Red Apple Rings',
    description: 'Crisp, orchard-fresh apple rings crafted without sulphites or artificial glazing. Naturally sweet crunch for desk snacking and granola bowls.',
    storageInstructions: 'Store in a cool, moisture-free pantry.',
    nutritionInfo: 'Per 100g: Energy 318 kcal | Dietary Fiber 8.9g | Iron 1.4mg',
    allergenInfo: '100% Natural Fruit. Gluten-Free & Vegan.',
    badges: ['High Fiber', 'No Sulphites', '100% Organic'],
    isFeatured: true,
  },

  // Fruit Powders (100 g pouches from image 2 top row)
  {
    name: 'Dehydrated Mango Powder',
    category: 'Fruit Powders',
    packSize: '100 g',
    price: 249,
    salePrice: 219,
    stockQuantity: 55,
    mainImage: '/images/products/mango-powder.jpg',
    ingredients: '100% Pure Dehydrated Mango Pulp',
    description: 'Velvety tropical mango powder bursting with natural sweetness. Ideal for smoothies, lassi, ice creams, protein shakes, and confectionery.',
    storageInstructions: 'Keep dry; use a dry spoon and reseal tightly.',
    nutritionInfo: 'Per 100g: Energy 365 kcal | Carbohydrates 88g | Vitamin A 28% DV',
    allergenInfo: '100% Natural Fruit Powder. No Anti-caking Agents.',
    badges: ['100% Natural', 'No Added Sugar'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Kiwi Powder',
    category: 'Fruit Powders',
    packSize: '100 g',
    price: 289,
    salePrice: 249,
    stockQuantity: 35,
    mainImage: '/images/products/kiwi-powder.jpg',
    ingredients: '100% Dehydrated Green Kiwi Fruit',
    description: 'Vibrant tangy-sweet kiwi powder rich in antioxidants and Vitamin C. Elevates mocktails, yogurt bowls, frostings, and immunity blends.',
    storageInstructions: 'Store in a cool dark cupboard; refrigerate in humid weather.',
    nutritionInfo: 'Per 100g: Energy 340 kcal | Vitamin C 135mg | Fiber 11g',
    allergenInfo: '100% Pure Fruit. Zero Artificial Colors.',
    badges: ['Rich in Vitamins', 'Zero Preservatives'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Orange Powder',
    category: 'Fruit Powders',
    packSize: '100 g',
    price: 229,
    salePrice: 199,
    stockQuantity: 52,
    mainImage: '/images/products/orange-powder.jpg',
    ingredients: '100% Whole Nagpur Orange Fruit Powder',
    description: 'Zesty golden orange powder capturing fresh citrus aroma and natural Vitamin C for beverages, bakery glazes, sauces, and wellness shots.',
    storageInstructions: 'Reseal tightly after use to preserve essential citrus oils.',
    nutritionInfo: 'Per 100g: Energy 345 kcal | Vitamin C 150mg | Calcium 140mg',
    allergenInfo: '100% Natural, Vegan & Gluten-Free.',
    badges: ['Vitamin C Boost', '100% Natural'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Banana Powder',
    category: 'Fruit Powders',
    packSize: '100 g',
    price: 199,
    salePrice: 169,
    stockQuantity: 64,
    mainImage: '/images/products/banana-powder.jpg',
    ingredients: '100% Dehydrated Ripe Banana',
    description: 'Gentle, naturally sweet banana powder rich in prebiotic resistant starch and potassium. Loved in baby porridges, pancakes, and shakes.',
    storageInstructions: 'Store in a cool, dry place away from moisture.',
    nutritionInfo: 'Per 100g: Energy 358 kcal | Potassium 1220mg | Fiber 8.2g',
    allergenInfo: 'Single-ingredient Fruit Powder. No Maltodextrin.',
    badges: ['Prebiotic Rich', 'No Added Sugar'],
    isFeatured: false,
  },
  {
    name: 'Dehydrated Apple Powder',
    category: 'Fruit Powders',
    packSize: '100 g',
    price: 259,
    salePrice: 229,
    stockQuantity: 40,
    mainImage: '/images/products/apple-powder.jpg',
    ingredients: '100% Dehydrated Red Apple',
    description: 'Clean, naturally sweet apple powder crafted from orchard apples. A healthy natural sweetener for oats, muffins, sauces, and baby foods.',
    storageInstructions: 'Keep sealed in a cool dry pantry.',
    nutritionInfo: 'Per 100g: Energy 350 kcal | Dietary Fiber 10.4g',
    allergenInfo: '100% Pure Apple. Gluten-Free & Vegan.',
    badges: ['Natural Sweetener', 'High Fiber'],
    isFeatured: false,
  },

  // Vegetable Powders (100 g pouches from image 2 bottom row)
  {
    name: 'Dehydrated Onion Powder',
    category: 'Vegetable Powders',
    packSize: '100 g',
    price: 179,
    salePrice: 149,
    stockQuantity: 75,
    mainImage: '/images/products/onion-powder.jpg',
    ingredients: '100% Farm-Fresh Red Nashik Onion',
    description: 'Finely milled sweet-savory red onion powder—no peeling, no tears, instant culinary depth for curries, marinades, dips, and spice rubs.',
    storageInstructions: 'Use a dry spoon and reseal tightly to prevent clumping.',
    nutritionInfo: 'Per 100g: Energy 341 kcal | Protein 9g | Dietary Fiber 15g',
    allergenInfo: '100% Pure Vegetable. No Flow Agents.',
    badges: ['Nashik Origin', 'Zero Additives'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Tomato Powder',
    category: 'Vegetable Powders',
    packSize: '100 g',
    price: 199,
    salePrice: 169,
    stockQuantity: 70,
    mainImage: '/images/products/tomato-powder.jpg',
    ingredients: '100% Vine-Ripened Red Tomatoes',
    description: 'Concentrated umami-rich tomato powder packed with natural lycopene. Reconstitutes into instant puree or elevates soups, pasta, and snacks.',
    storageInstructions: 'Store in a cool dark place; keep away from steam.',
    nutritionInfo: 'Per 100g: Energy 302 kcal | Protein 12.9g | Lycopene Rich',
    allergenInfo: '100% Pure Tomato. No Artificial Color.',
    badges: ['Lycopene Rich', 'Chef Essential'],
    isFeatured: true,
  },
  {
    name: 'Dehydrated Garlic Powder',
    category: 'Vegetable Powders',
    packSize: '100 g',
    price: 189,
    salePrice: 159,
    stockQuantity: 80,
    mainImage: '/images/products/garlic-powder.jpg',
    ingredients: '100% Peeled & Dehydrated Indian Garlic Cloves',
    description: 'Bold, aromatic garlic powder cold-milled to preserve allicin notes. Zero husk, zero preservatives—instant gourmet flavor for everyday cooking.',
    storageInstructions: 'Store sealed in a dry pantry.',
    nutritionInfo: 'Per 100g: Energy 331 kcal | Protein 16.5g | Calcium 79mg',
    allergenInfo: '100% Pure Garlic. No Starch Fillers.',
    badges: ['Bold Aroma', 'No Preservatives'],
    isFeatured: true,
  },

  // Herbal & Superfood Powders (100 g pouch from image 2 bottom right)
  {
    name: 'Dehydrated Moringa Powder',
    category: 'Herbal & Superfood Powders',
    packSize: '100 g',
    price: 249,
    salePrice: 209,
    stockQuantity: 58,
    mainImage: '/images/products/moringa-powder.jpg',
    ingredients: '100% Shade-Dried Organic Moringa Oleifera Leaves',
    description: 'Vibrant emerald superfood leaf powder shade-dried to protect plant protein, iron, calcium, and chlorophyll. Stir into warm water, smoothies, or dals.',
    storageInstructions: 'Store away from sunlight to maintain deep green potency.',
    nutritionInfo: 'Per 100g: Energy 290 kcal | Protein 27g | Iron 28mg | Calcium 1850mg',
    allergenInfo: '100% Pure Leaf Powder. Organic & Vegan.',
    badges: ['Superfood', '27% Plant Protein', 'Shade Dried'],
    isFeatured: true,
  },
];

async function main() {
  await connectDB();

  const catMap = new Map<string, mongoose.Types.ObjectId>();
  for (const c of categoriesData) {
    const slug = slugify(c.name);
    const cat = await Category.findOneAndUpdate(
      { slug },
      { name: c.name, slug, description: c.description, image: c.image },
      { upsert: true, new: true }
    );
    catMap.set(c.name, cat._id as mongoose.Types.ObjectId);
  }

  for (const item of productsData) {
    const catId = catMap.get(item.category);
    if (!catId) continue;
    const slug = slugify(item.name);
    await Product.findOneAndUpdate(
      { slug },
      {
        name: item.name,
        slug,
        category: catId,
        packSize: item.packSize,
        price: item.price,
        salePrice: item.salePrice,
        stockQuantity: item.stockQuantity,
        status: 'published',
        mainImage: item.mainImage,
        gallery: [item.mainImage],
        ingredients: item.ingredients,
        description: item.description,
        storageInstructions: item.storageInstructions,
        nutritionInfo: item.nutritionInfo,
        allergenInfo: item.allergenInfo,
        badges: item.badges,
        isFeatured: item.isFeatured,
        isSampleData: false,
      },
      { upsert: true, new: true }
    );
  }

  await Coupon.findOneAndUpdate(
    { code: 'DORA10' },
    {
      code: 'DORA10',
      description: '10% off on orders above ₹499 (max ₹250)',
      type: 'percent',
      value: 10,
      minOrderAmount: 499,
      maxDiscount: 250,
      active: true,
    },
    { upsert: true }
  );

  await Coupon.findOneAndUpdate(
    { code: 'FRESH100' },
    {
      code: 'FRESH100',
      description: 'Flat ₹100 off on orders above ₹999',
      type: 'flat',
      value: 100,
      minOrderAmount: 999,
      active: true,
    },
    { upsert: true }
  );

  console.log(`Seeded ${categoriesData.length} categories, ${productsData.length} published products, and 2 coupons.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
