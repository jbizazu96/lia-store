import type {StoreKind} from "@/config/storeKinds";

/** A category LIA can add by itself, with its picture. */
export interface CategoryIdea {
  name: string;
  /** Also the picture's file name in public/images/categories. */
  picture: string;
  /** Other names for the same thing. Nothing is suggested twice. */
  also?: string[];
}

export interface CategoryIdeaGroup {
  id: string;
  title: string;
  kind: StoreKind;
  ideas: CategoryIdea[];
}

/*
 * Each group shares one tax type, so things that are usually taxed in another
 * way, such as sweets or drinks, have their own group. Alcohol, tobacco and
 * medicine are left out on purpose: selling them needs licenses.
 */
export const CATEGORY_IDEAS: CategoryIdeaGroup[] = [
  {id: "food", title: "Food to cook and eat at home", kind: "grocery", ideas: [
    {name: "Fruit", picture: "grapes", also: ["Fresh fruit", "Produce", "Fresh produce", "Fruit & vegetables"]},
    {name: "Vegetables", picture: "broccoli", also: ["Fresh vegetables", "Produce", "Fresh produce", "Fruit & vegetables"]},
    {name: "Fresh herbs", picture: "herb", also: ["Herbs"]},
    {name: "Yams & plantain", picture: "roasted-sweet-potato", also: ["Yams", "Cassava", "Plantain", "Yams, cassava & plantain", "Roots & tubers", "Tubers"]},
    {name: "Meat", picture: "cut-of-meat", also: ["Fresh meat", "Beef", "Meat & poultry", "Meat & seafood", "Meat & fish"]},
    {name: "Goat & lamb", picture: "meat-on-bone", also: ["Goat meat", "Lamb"]},
    {name: "Chicken & turkey", picture: "poultry-leg", also: ["Poultry", "Chicken", "Meat & poultry"]},
    {name: "Fish", picture: "fish", also: ["Fresh fish", "Seafood", "Fish & seafood", "Meat & seafood", "Meat & fish"]},
    {name: "Shrimp & shellfish", picture: "shrimp", also: ["Shellfish", "Seafood", "Fish & seafood", "Meat & seafood"]},
    {name: "Smoked & dried fish", picture: "fish", also: ["Dried fish", "Smoked fish", "Stockfish"]},
    {name: "Eggs", picture: "egg", also: ["Dairy & eggs", "Eggs & dairy"]},
    {name: "Milk & cream", picture: "glass-of-milk", also: ["Milk", "Dairy", "Dairy & eggs"]},
    {name: "Butter", picture: "butter", also: ["Butter & margarine", "Dairy", "Dairy & eggs"]},
    {name: "Cheese", picture: "cheese-wedge", also: ["Dairy", "Dairy & eggs"]},
    {name: "Bread & bakery", picture: "bread", also: ["Bakery", "Bread", "Baked goods"]},
    {name: "Rice", picture: "cooked-rice", also: ["Rice & grains", "Grains"]},
    {name: "Flour & fufu", picture: "sheaf-of-rice", also: ["Flour", "Fufu", "Fufu & flour"]},
    {name: "Beans & lentils", picture: "beans", also: ["Beans", "Legumes", "Beans & grains"]},
    {name: "Pasta & noodles", picture: "spaghetti", also: ["Pasta", "Noodles"]},
    {name: "Breakfast & cereal", picture: "bowl-with-spoon", also: ["Breakfast", "Cereal"]},
    {name: "Canned food", picture: "canned-food", also: ["Canned goods", "Canned & packaged"]},
    {name: "Cooking oil", picture: "olive", also: ["Oils", "Palm oil", "Oil", "Oils & vinegar"]},
    {name: "Spices & seasonings", picture: "salt", also: ["Spices", "Seasonings"]},
    {name: "Garlic, ginger & onions", picture: "garlic"},
    {name: "Hot peppers", picture: "hot-pepper", also: ["Peppers"]},
    {name: "Sauces & condiments", picture: "jar", also: ["Sauces", "Condiments"]},
    {name: "Nuts & seeds", picture: "peanuts", also: ["Nuts"]},
    {name: "Honey & spreads", picture: "honey-pot", also: ["Honey", "Spreads", "Jam & spreads"]},
    {name: "Baking supplies", picture: "cupcake", also: ["Baking"]},
    {name: "Frozen food", picture: "ice", also: ["Frozen", "Frozen foods"]},
    {name: "Tea & coffee", picture: "hot-beverage", also: ["Coffee", "Tea", "Coffee & tea"]},
    {name: "Plant-based food", picture: "seedling", also: ["Vegan", "Vegetarian"]},
    {name: "Baby food", picture: "baby-bottle", also: ["Baby", "Baby products"]},
  ]},
  {id: "treats", title: "Snacks and sweets", kind: "grocery", ideas: [
    {name: "Snacks", picture: "popcorn", also: ["Chips & snacks"]},
    {name: "Cookies & crackers", picture: "cookie", also: ["Cookies", "Biscuits"]},
    {name: "Chocolate & candy", picture: "candy", also: ["Candy", "Sweets", "Chocolate"]},
    {name: "Ice cream", picture: "ice-cream"},
  ]},
  {id: "drinks", title: "Cold drinks", kind: "grocery", ideas: [
    {name: "Juice", picture: "beverage-box", also: ["Juices", "Drinks", "Beverages"]},
    {name: "Soda & soft drinks", picture: "cup-with-straw", also: ["Soda", "Soft drinks", "Drinks", "Beverages"]},
    {name: "Water", picture: "droplet", also: ["Drinks", "Beverages"]},
  ]},
  {id: "home", title: "Home, beauty and more", kind: "grocery", ideas: [
    {name: "Hair care", picture: "hair-pick", also: ["Hair", "Hair products"]},
    {name: "Skin care & beauty", picture: "lotion-bottle", also: ["Beauty", "Skin care", "Beauty & personal care", "Health & beauty"]},
    {name: "Makeup", picture: "lipstick", also: ["Cosmetics"]},
    {name: "Soap & bath", picture: "soap", also: ["Soap", "Bath", "Personal care", "Beauty & personal care"]},
    {name: "Mouth & teeth care", picture: "toothbrush", also: ["Oral care", "Personal care"]},
    {name: "Cleaning supplies", picture: "sponge", also: ["Cleaning", "Household", "Household supplies"]},
    {name: "Laundry", picture: "basket", also: ["Household", "Household supplies"]},
    {name: "Paper goods", picture: "roll-of-paper", also: ["Paper products", "Household", "Household supplies"]},
    {name: "Kitchen & cookware", picture: "cooking", also: ["Cookware", "Kitchen", "Kitchenware"]},
    {name: "Clothing", picture: "dress", also: ["Clothes", "African clothing", "Fashion"]},
    {name: "Fabric & sewing", picture: "thread", also: ["Fabric", "African fabric"]},
    {name: "Jewelry & accessories", picture: "gem-stone", also: ["Jewelry", "Accessories"]},
    {name: "Bags", picture: "handbag", also: ["Handbags"]},
    {name: "Arts & crafts", picture: "artist-palette", also: ["Crafts", "Art"]},
    {name: "Candles & incense", picture: "candle", also: ["Candles", "Incense"]},
    {name: "Flowers & plants", picture: "bouquet", also: ["Flowers", "Plants"]},
    {name: "Gifts", picture: "wrapped-gift", also: ["Gifts & cards"]},
    {name: "Party supplies", picture: "balloon", also: ["Party"]},
    {name: "Toys & games", picture: "teddy-bear", also: ["Toys", "Games"]},
    {name: "Books", picture: "books"},
    {name: "School & office", picture: "pencil", also: ["Office supplies", "School supplies", "Stationery"]},
    {name: "Phone accessories", picture: "mobile-phone", also: ["Electronics"]},
    {name: "Pet supplies", picture: "paw-prints", also: ["Pets", "Pet food"]},
  ]},
  {id: "menu", title: "Restaurant menu", kind: "restaurant", ideas: [
    {name: "Starters", picture: "falafel", also: ["Appetizers", "Small plates"]},
    {name: "Soups", picture: "steaming-bowl", also: ["Soup", "Soups & stews"]},
    {name: "Salads", picture: "green-salad", also: ["Salad"]},
    {name: "Main dishes", picture: "fork-and-knife-with-plate", also: ["Mains", "Entrees", "Main courses"]},
    {name: "Rice dishes", picture: "curry-rice", also: ["Jollof rice"]},
    {name: "Stews", picture: "pot-of-food", also: ["Soups & stews", "Stews & sauces"]},
    {name: "Fufu & swallows", picture: "bowl-with-spoon", also: ["Swallows", "Swallow"]},
    {name: "Grilled meat", picture: "meat-on-bone", also: ["Grill", "Grilled", "Barbecue", "BBQ", "Suya"]},
    {name: "Steaks", picture: "cut-of-meat", also: ["Steak"]},
    {name: "Chicken dishes", picture: "poultry-leg", also: ["Wings", "Fried chicken"]},
    {name: "Seafood dishes", picture: "fried-shrimp", also: ["Fish dishes"]},
    {name: "Noodles & pasta dishes", picture: "spaghetti", also: ["Pasta dishes", "Noodle dishes"]},
    {name: "Vegetarian dishes", picture: "eggplant", also: ["Vegetarian", "Vegan", "Vegan dishes"]},
    {name: "Burgers", picture: "hamburger"},
    {name: "Sandwiches", picture: "sandwich", also: ["Subs", "Sandwiches & wraps"]},
    {name: "Wraps & shawarma", picture: "stuffed-flatbread", also: ["Wraps", "Shawarma", "Kebabs", "Sandwiches & wraps"]},
    {name: "Hot dogs", picture: "hot-dog"},
    {name: "Pizza", picture: "pizza"},
    {name: "Tacos", picture: "taco"},
    {name: "Burritos", picture: "burrito"},
    {name: "Sushi", picture: "sushi"},
    {name: "Dumplings", picture: "dumpling"},
    {name: "Breakfast dishes", picture: "pancakes", also: ["Brunch", "Breakfast & brunch"]},
    {name: "Kids’ meals", picture: "waffle", also: ["Kids menu", "For kids"]},
    {name: "Lunch boxes", picture: "bento-box", also: ["Lunch", "Lunch specials"]},
    {name: "Family meals", picture: "takeout-box", also: ["Combos", "Combo meals"]},
    {name: "Party trays", picture: "shallow-pan-of-food", also: ["Catering"]},
    {name: "Side dishes", picture: "french-fries", also: ["Sides"]},
    {name: "Flatbreads", picture: "flatbread", also: ["Injera", "Naan"]},
    {name: "Extra sauces", picture: "jar", also: ["Dips", "Sauces & dips"]},
    {name: "Pastries", picture: "croissant", also: ["Pastry"]},
    {name: "Doughnuts & puff-puff", picture: "doughnut", also: ["Doughnuts", "Donuts"]},
    {name: "Cakes", picture: "birthday-cake", also: ["Cake"]},
    {name: "Desserts", picture: "shortcake", also: ["Dessert"]},
    {name: "Hot drinks", picture: "teacup-without-handle", also: ["Coffee drinks"]},
    {name: "Cold drinks", picture: "cup-with-straw", also: ["Soft drinks", "Drinks", "Beverages"]},
    {name: "Juices & smoothies", picture: "tropical-drink", also: ["Smoothies", "Fresh juice"]},
    {name: "Bubble tea", picture: "bubble-tea", also: ["Boba"]},
  ]},
];
