const bcrypt = require('bcryptjs');
const User = require('../models/User');
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');
const Setting = require('../models/Setting');

const DEFAULT_MENU_ITEMS = [
  {
    name: 'Cheeseburger',
    slug: 'cheeseburger',
    category: 'Burgers & Sandwiches',
    price: 250,
    description: 'Flame-grilled juicy patty layered with melted cheddar, crisp lettuce, tomatoes, pickles, and signature burger sauce in a toasted brioche bun.',
    image: '/uploads/menu/cheeseburger.jpg',
    isAvailable: true,
    isVeg: false,
    badge: 'Bestseller',
    sortOrder: 1,
  },
  {
    name: 'Cheese Sandwich',
    slug: 'cheese-sandwich',
    category: 'Burgers & Sandwiches',
    price: 210,
    description: 'Golden toasted artisan bread stuffed with triple-blend melted mozzarella and cheddar, sweet corn, and herb butter.',
    image: '/uploads/menu/cheese-sandwich.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Popular',
    sortOrder: 2,
  },
  {
    name: 'Chicken Burgers',
    slug: 'chicken-burgers',
    category: 'Burgers & Sandwiches',
    price: 222,
    description: 'Crispy tender herb-crusted chicken fillet topped with creamy mayo, crunchy slaw, and caramelized onions on a warm sesame bun.',
    image: '/uploads/menu/chicken-burgers.jpg',
    isAvailable: true,
    isVeg: false,
    badge: 'Chef Special',
    sortOrder: 3,
  },
  {
    name: 'Spicy Chicken',
    slug: 'spicy-chicken',
    category: 'Crispy & Snacks',
    price: 300,
    description: 'Fiery peri-peri tossed crispy chicken strips glazed with smoky chilli garlic sauce and served with cooling ranch dip.',
    image: '/uploads/menu/spicy-chicken.jpg',
    isAvailable: true,
    isVeg: false,
    badge: 'Spicy',
    sortOrder: 4,
  },
  {
    name: 'Hot Dog',
    slug: 'hot-dog',
    category: 'Burgers & Sandwiches',
    price: 210,
    description: 'Classic smoked sausage nestled in a soft bakery roll with tangy mustard, tomato relish, caramelized onions, and cheese drizzle.',
    image: '/uploads/menu/hot-dog.jpg',
    isAvailable: true,
    isVeg: false,
    badge: '',
    sortOrder: 5,
  },
  {
    name: 'Appetizers',
    slug: 'appetizers',
    category: 'Salads & Starters',
    price: 400,
    description: 'Grand Chaitu sharing platter featuring crispy onion rings, loaded cheese bites, spiced potato wedges, and trio of house dips.',
    image: '/uploads/menu/appetizers.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Sharing Platter',
    sortOrder: 6,
  },
  {
    name: 'Fruit Salad',
    slug: 'fruit-salad',
    category: 'Salads & Starters',
    price: 250,
    description: 'Chilled seasonal medley of fresh strawberries, kiwi, mango, apple, and pomegranate finished with honey-lime mint dressing.',
    image: '/uploads/menu/fruit-salad.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Fresh',
    sortOrder: 7,
  },
  {
    name: 'Cocktails',
    slug: 'cocktails',
    category: 'Beverages & Shakes',
    price: 300,
    description: 'Signature handcrafted zero-proof tropical mocktail coolers infused with passionfruit, mint, citrus zest, and sparkling soda.',
    image: '/uploads/menu/cocktails.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Signature',
    sortOrder: 8,
  },
  {
    name: 'Nuggets',
    slug: 'nuggets',
    category: 'Crispy & Snacks',
    price: 400,
    description: 'Golden-fried crunchy bite-sized chicken nuggets seasoned with secret spices and paired with smoky BBQ and garlic aioli dips.',
    image: '/uploads/menu/nuggets.jpg',
    isAvailable: true,
    isVeg: false,
    badge: 'Crispy',
    sortOrder: 9,
  },
  {
    name: 'Sandwich',
    slug: 'sandwich',
    category: 'Burgers & Sandwiches',
    price: 200,
    description: 'Triple-decker club sandwich stacked with crisp cucumber, vine tomatoes, spiced paneer/veggie filling, and mint chutney.',
    image: '/uploads/menu/sandwich.jpg',
    isAvailable: true,
    isVeg: true,
    badge: '',
    sortOrder: 10,
  },
  {
    name: 'French Fries',
    slug: 'french-fries',
    category: 'Crispy & Snacks',
    price: 199,
    description: 'Extra-crispy golden skin-on potato fries dusted with sea salt and optional peri-peri masala, served piping hot with ketchup.',
    image: '/uploads/menu/french-fries.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Bestseller',
    sortOrder: 11,
  },
  {
    name: 'Milk Shake',
    slug: 'milk-shake',
    category: 'Beverages & Shakes',
    price: 300,
    description: 'Thick Belgian chocolate & vanilla bean ice cream shake topped with whipped cream, choco-chips, and wafer crunch.',
    image: '/uploads/menu/milk-shake.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Creamy',
    sortOrder: 12,
  },
  {
    name: 'Iced Tea',
    slug: 'iced-tea',
    category: 'Beverages & Shakes',
    price: 100,
    description: 'Refreshing cold-brewed peach and lemon iced tea shaken over crystal ice with fresh mint sprigs.',
    image: '/uploads/menu/iced-tea.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Chilled',
    sortOrder: 13,
  },
  {
    name: 'Orange Juice',
    slug: 'orange-juice',
    category: 'Beverages & Shakes',
    price: 99,
    description: '100% freshly cold-pressed Valencia orange juice with natural citrus pulp and zero added sugar.',
    image: '/uploads/menu/orange-juice.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Fresh Pressed',
    sortOrder: 14,
  },
  {
    name: 'Lemon Tea',
    slug: 'lemon-tea',
    category: 'Beverages & Shakes',
    price: 49,
    description: 'Soothing freshly brewed Assam black tea balanced with zesty lemon juice and a hint of honey.',
    image: '/uploads/menu/lemon-tea.jpg',
    isAvailable: true,
    isVeg: true,
    badge: 'Value Pick',
    sortOrder: 15,
  },
];

async function seedDatabase() {
  // 1. Seed Restaurant Settings
  await Setting.findOneAndUpdate(
    { key: 'restaurant' },
    {
      $setOnInsert: {
        key: 'restaurant',
        restaurantName: process.env.RESTAURANT_NAME || 'CHAITU FOODS',
        contactPhone: process.env.RESTAURANT_PHONE || '7989890353',
        openingHours: process.env.RESTAURANT_HOURS || '9:00 AM – 10:00 PM',
        upiId: process.env.UPI_ID || '7989890353@ybl',
        paymentQrImage: '/uploads/qr/restaurant-upi-qr.jpeg',
        paymentInstructions:
          'Scan the Chaitu Foods UPI QR code using PhonePe, GPay, Paytm, FamPay or any UPI app. Pay the exact amount and enter your 12-digit UTR / Transaction ID.',
      },
    },
    { upsert: true, new: true }
  );

  // 2. Seed Admin Account if none exists
  const adminExists = await User.findOne({ role: 'admin' });
  if (!adminExists) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChaituAdmin@2026';
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.create({
      name: process.env.ADMIN_NAME || 'Chaitu Foods Admin',
      email: process.env.ADMIN_EMAIL || 'admin@chaitufoods.com',
      mobile: process.env.ADMIN_MOBILE || '7989890353',
      passwordHash,
      role: 'admin',
      defaultAddress: 'Chaitu Foods Kitchen, Main Counter',
    });
    console.log('Seeded default private administrator account.');
  }

  // 3. Seed 10 Tables (Table 01 .. Table 10) if empty
  const tableCount = await Table.countDocuments();
  if (tableCount === 0) {
    const tables = Array.from({ length: 10 }, (_, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      return {
        tableNumber: `TABLE ${num}`,
        displayName: `Table ${num}`,
        capacity: idx % 3 === 0 ? 6 : 4,
        status: 'AVAILABLE',
      };
    });
    await Table.insertMany(tables);
    console.log('Seeded Tables 01 to 10.');
  }

  // 4. Seed 15 Menu Items if empty
  const menuCount = await MenuItem.countDocuments();
  if (menuCount === 0) {
    await MenuItem.insertMany(DEFAULT_MENU_ITEMS);
    console.log('Seeded 15 Chaitu Foods menu items.');
  }
}

module.exports = { seedDatabase, DEFAULT_MENU_ITEMS };
