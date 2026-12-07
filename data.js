'use strict';
/*
  Sample data for the StockWise demo. All names and suppliers are made up.
  Product row: [name, category, unit, cost, price, qty, reorderLevel, supplier, location, expiresInDays]
  price 0 = ingredient / supply that is not sold on its own.
  Recipe row:  [menu item, price, [[product name, qty used per item], ...]]
*/
const SAMPLE = {
  cafe: {
    name: 'Bean Corner Café',
    demand: 22,
    products: [
      ['Espresso beans', 'Coffee', 'kg', 18, 0, 6, 4, 'Bean & Co Roasters', '', 90],
      ['Whole milk', 'Dairy', 'L', 1.1, 0, 14, 20, 'FreshFarm Dairy', '', 5],
      ['Oat milk', 'Dairy', 'L', 2.4, 0, 9, 6, 'FreshFarm Dairy', '', 30],
      ['Chocolate syrup', 'Syrups', 'L', 6.5, 0, 2, 1, 'Sweet Supply Co', '', 120],
      ['Vanilla syrup', 'Syrups', 'L', 6.5, 0, 0.6, 1, 'Sweet Supply Co', '', 120],
      ['Sugar', 'Dry goods', 'kg', 1.2, 0, 8, 3, 'Metro Wholesale', '', 365],
      ['12oz cups', 'Packaging', 'pcs', 0.08, 0, 420, 300, 'PackRight', '', null],
      ['Cup lids', 'Packaging', 'pcs', 0.03, 0, 180, 300, 'PackRight', '', null],
      ['Croissant', 'Bakery', 'pcs', 0.9, 3.5, 24, 12, 'Golden Bakery', '', 2],
      ['Blueberry muffin', 'Bakery', 'pcs', 1.0, 3.75, 10, 12, 'Golden Bakery', '', 3],
      ['Bottled water 500ml', 'Drinks', 'pcs', 0.3, 1.5, 48, 24, 'Metro Wholesale', '', 300],
      ['Orange juice 330ml', 'Drinks', 'pcs', 0.8, 3.0, 20, 12, 'Metro Wholesale', '', 20]
    ],
    recipes: [
      ['Espresso', 2.5, [['Espresso beans', 0.018], ['12oz cups', 1]]],
      ['Cappuccino', 4.0, [['Espresso beans', 0.018], ['Whole milk', 0.15], ['12oz cups', 1], ['Cup lids', 1]]],
      ['Latte', 4.5, [['Espresso beans', 0.018], ['Whole milk', 0.22], ['12oz cups', 1], ['Cup lids', 1]]],
      ['Oat latte', 5.0, [['Espresso beans', 0.018], ['Oat milk', 0.22], ['12oz cups', 1], ['Cup lids', 1]]],
      ['Mocha', 5.0, [['Espresso beans', 0.018], ['Whole milk', 0.18], ['Chocolate syrup', 0.03], ['12oz cups', 1], ['Cup lids', 1]]],
      ['Vanilla latte', 5.0, [['Espresso beans', 0.018], ['Whole milk', 0.2], ['Vanilla syrup', 0.02], ['12oz cups', 1], ['Cup lids', 1]]]
    ]
  },

  restaurant: {
    name: 'Harbor Grill',
    demand: 14,
    products: [
      ['Chicken breast', 'Meat', 'kg', 6.5, 0, 12, 8, 'Prime Meats', '', 4],
      ['Beef mince', 'Meat', 'kg', 8, 0, 5, 8, 'Prime Meats', '', 3],
      ['Jasmine rice', 'Dry goods', 'kg', 1.4, 0, 40, 20, 'Metro Wholesale', '', 365],
      ['Spaghetti', 'Dry goods', 'kg', 1.8, 0, 15, 8, 'Metro Wholesale', '', 400],
      ['Tomatoes', 'Produce', 'kg', 2.2, 0, 9, 6, 'Green Valley Produce', '', 6],
      ['Onions', 'Produce', 'kg', 1.1, 0, 3, 5, 'Green Valley Produce', '', 20],
      ['Lettuce', 'Produce', 'pcs', 0.9, 0, 8, 10, 'Green Valley Produce', '', 5],
      ['Olive oil', 'Dry goods', 'L', 7.5, 0, 6, 3, 'Metro Wholesale', '', 300],
      ['Cheddar cheese', 'Dairy', 'kg', 9, 0, 4, 2, 'FreshFarm Dairy', '', 25],
      ['Burger buns', 'Bakery', 'pcs', 0.35, 0, 60, 40, 'Golden Bakery', '', 4],
      ['Soft drink can', 'Drinks', 'pcs', 0.45, 2.5, 96, 48, 'Metro Wholesale', '', 240],
      ['Sparkling water 750ml', 'Drinks', 'pcs', 1.1, 4.0, 24, 12, 'Metro Wholesale', '', 365]
    ],
    recipes: [
      ['Classic burger', 12, [['Beef mince', 0.18], ['Burger buns', 1], ['Cheddar cheese', 0.03], ['Lettuce', 0.1], ['Tomatoes', 0.05], ['Onions', 0.03]]],
      ['Chicken rice bowl', 11, [['Chicken breast', 0.2], ['Jasmine rice', 0.12], ['Tomatoes', 0.05], ['Olive oil', 0.01]]],
      ['Spaghetti bolognese', 13, [['Spaghetti', 0.14], ['Beef mince', 0.12], ['Tomatoes', 0.15], ['Onions', 0.04], ['Olive oil', 0.015], ['Cheddar cheese', 0.015]]],
      ['Garden salad', 8, [['Lettuce', 0.5], ['Tomatoes', 0.1], ['Onions', 0.02], ['Olive oil', 0.02], ['Cheddar cheese', 0.02]]]
    ]
  },

  hotel: {
    name: 'Seaview Hotel',
    demand: 10,
    products: [
      ['Bath towels', 'Linen', 'pcs', 6, 0, 180, 150, 'HotelLinen Pro', 'Laundry', null],
      ['Bed sheet sets', 'Linen', 'set', 22, 0, 95, 100, 'HotelLinen Pro', 'Laundry', null],
      ['Pillow cases', 'Linen', 'pcs', 3, 0, 260, 150, 'HotelLinen Pro', 'Laundry', null],
      ['Shampoo 30ml', 'Amenities', 'pcs', 0.25, 0, 340, 300, 'Amenity World', 'Housekeeping', null],
      ['Body wash 30ml', 'Amenities', 'pcs', 0.25, 0, 210, 300, 'Amenity World', 'Housekeeping', null],
      ['Soap bars', 'Amenities', 'pcs', 0.15, 0, 520, 300, 'Amenity World', 'Housekeeping', null],
      ['Coffee pods', 'Amenities', 'pcs', 0.35, 0, 150, 200, 'Bean & Co Roasters', 'Housekeeping', null],
      ['Toilet rolls', 'Housekeeping', 'pcs', 0.22, 0, 640, 400, 'CleanPro Supplies', 'Main store', null],
      ['Cleaning liquid', 'Housekeeping', 'L', 3.2, 0, 28, 20, 'CleanPro Supplies', 'Main store', null],
      ['Minibar water', 'Minibar', 'pcs', 0.3, 4, 120, 80, 'Metro Wholesale', 'Minibar', null],
      ['Minibar chips', 'Minibar', 'pcs', 0.6, 5, 45, 60, 'Metro Wholesale', 'Minibar', null],
      ['Minibar soda', 'Minibar', 'pcs', 0.45, 4.5, 90, 60, 'Metro Wholesale', 'Minibar', null],
      ['LED bulbs', 'Maintenance', 'pcs', 2.1, 0, 35, 20, 'BuildRight Hardware', 'Maintenance', null]
    ]
  },

  supermarket: {
    name: 'FreshMart Supermarket',
    demand: 30,
    products: [
      ['Jasmine rice 5kg', 'Grocery', 'bag', 6.2, 9.5, 64, 30, 'Metro Wholesale', '', 365],
      ['Cooking oil 1L', 'Grocery', 'bottle', 2.1, 3.49, 18, 24, 'Metro Wholesale', '', 300],
      ['Sugar 1kg', 'Grocery', 'pack', 0.85, 1.49, 55, 30, 'Metro Wholesale', '', 365],
      ['Instant noodles', 'Grocery', 'pack', 0.22, 0.59, 300, 150, 'Metro Wholesale', '', 270],
      ['Eggs (tray of 30)', 'Dairy & eggs', 'tray', 3.6, 5.99, 22, 15, 'FreshFarm Dairy', '', 14],
      ['Fresh milk 1L', 'Dairy & eggs', 'bottle', 0.95, 1.79, 40, 36, 'FreshFarm Dairy', '', 6],
      ['White bread loaf', 'Bakery', 'pcs', 0.9, 2.29, 12, 20, 'Golden Bakery', '', 3],
      ['Bananas', 'Produce', 'kg', 0.7, 1.39, 25, 20, 'Green Valley Produce', '', 4],
      ['Chicken thighs 1kg', 'Meat', 'pack', 3.4, 5.99, 8, 12, 'Prime Meats', '', 3],
      ['Bottled water 6-pack', 'Drinks', 'pack', 1.6, 3.29, 80, 40, 'Metro Wholesale', '', 365],
      ['Toothpaste 100ml', 'Personal care', 'pcs', 1.1, 2.49, 48, 24, 'HomeCare Distributors', '', 700],
      ['Laundry detergent 2kg', 'Household', 'pack', 4.2, 7.99, 14, 12, 'HomeCare Distributors', '', null]
    ]
  },

  warehouse: {
    name: 'Prime Distribution Co.',
    demand: 12,
    products: [
      ['Canned tomatoes (case of 24)', 'Canned goods', 'case', 14, 21, 420, 200, 'Sunny Foods Mfg', 'A-01-01', 540],
      ['Flour 25kg sack', 'Dry goods', 'sack', 11, 16, 180, 120, 'Millers United', 'A-02-03', 240],
      ['Rice 50kg sack', 'Dry goods', 'sack', 38, 52, 140, 100, 'Millers United', 'A-03-02', 365],
      ['Sugar 50kg sack', 'Dry goods', 'sack', 30, 41, 75, 90, 'Millers United', 'A-03-04', 365],
      ['Instant noodles (box of 40)', 'Dry goods', 'box', 7, 11, 510, 250, 'Sunny Foods Mfg', 'A-04-01', 270],
      ['Cooking oil 20L drum', 'Oils', 'drum', 28, 39, 65, 80, 'Sunny Foods Mfg', 'B-01-02', 300],
      ['Paper towels (case of 12)', 'Household', 'case', 9, 14, 300, 150, 'HomeCare Distributors', 'B-02-01', null],
      ['Detergent (case of 6 × 2kg)', 'Household', 'case', 22, 33, 48, 60, 'HomeCare Distributors', 'B-03-02', null],
      ['Soft drinks (case of 24)', 'Beverages', 'case', 8.5, 13, 260, 200, 'Metro Wholesale', 'C-01-03', 300],
      ['Bottled water (pallet, 84 packs)', 'Beverages', 'pallet', 95, 140, 22, 10, 'Metro Wholesale', 'C-04-01', 365]
    ]
  }
};
