import type { TableFlowStore } from "./types";

export function createSeedStore(): TableFlowStore {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  return {
    version: 1,
    revision: 1,
    nextOrderSeq: 103,
    restaurant: {
      id: "rest-daily-roast",
      slug: "the-daily-roast",
      name: "The Daily Roast",
      tagline: "Bold coffee. Honest plates. Zero waiting.",
      description:
        "Independent all-day cafe & casual kitchen serving specialty roasts, crisp small plates, and comfort bowls made fresh to order.",
      address: "14 Church Street, Indiranagar, Bengaluru 560038",
      phone: "+91 80 4123 8890",
      hours: "8:00 AM – 11:00 PM Daily",
      coverImage:
        "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80",
    },
    tables: [
      { id: "tbl-01", code: "T01", label: "Table 01", seats: 2, zone: "Window" },
      { id: "tbl-02", code: "T02", label: "Table 02", seats: 2, zone: "Window" },
      { id: "tbl-03", code: "T03", label: "Table 03", seats: 4, zone: "Main Hall" },
      { id: "tbl-04", code: "T04", label: "Table 04", seats: 4, zone: "Main Hall" },
      { id: "tbl-05", code: "T05", label: "Table 05", seats: 6, zone: "Courtyard" },
      { id: "tbl-06", code: "T06", label: "Table 06", seats: 4, zone: "Courtyard" },
    ],
    categories: [
      { id: "cat-breakfast", name: "Breakfast", sortOrder: 1, visible: true },
      { id: "cat-small-plates", name: "Small Plates", sortOrder: 2, visible: true },
      { id: "cat-mains", name: "Main Course", sortOrder: 3, visible: true },
      {
        id: "cat-burgers",
        name: "Burgers & Sandwiches",
        sortOrder: 4,
        visible: true,
      },
      { id: "cat-beverages", name: "Beverages", sortOrder: 5, visible: true },
      { id: "cat-desserts", name: "Desserts", sortOrder: 6, visible: true },
    ],
    menuItems: [
      {
        id: "item-pancakes",
        categoryId: "cat-breakfast",
        name: "Classic Pancakes",
        description:
          "Fluffy buttermilk stack with whipped butter, toasted almonds, and warm maple drizzle.",
        pricePaise: 26000,
        image:
          "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        popular: true,
        modifiers: [
          { id: "mod-maple", name: "Extra Maple Syrup", pricePaise: 4000 },
          { id: "mod-berries", name: "Fresh Berry Compote", pricePaise: 6000 },
        ],
      },
      {
        id: "item-masala-omelette",
        categoryId: "cat-breakfast",
        name: "Masala Omelette",
        description:
          "Three-egg spiced omelette with green chilli, coriander, red onion, and buttered sourdough toast.",
        pricePaise: 22000,
        image:
          "https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=800&q=80",
        dietary: "non_veg",
        available: true,
        modifiers: [
          { id: "mod-cheese-om", name: "Add Cheddar Cheese", pricePaise: 4500 },
          { id: "mod-toast-om", name: "Extra Sourdough Slice", pricePaise: 4000 },
        ],
      },
      {
        id: "item-potato-wedges",
        categoryId: "cat-small-plates",
        name: "Crispy Potato Wedges",
        description:
          "Hand-cut skin-on wedges tossed in garlic herb dust, served with house roasted garlic dip.",
        pricePaise: 19000,
        image:
          "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-truffle", name: "Cheese & Herb Drizzle", pricePaise: 5000 },
        ],
      },
      {
        id: "item-paneer-tikka",
        categoryId: "cat-small-plates",
        name: "Paneer Tikka",
        description:
          "Char-grilled cottage cheese cubes marinated in smoked yoghurt, peppers, and mint chutney.",
        pricePaise: 32000,
        image:
          "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        popular: true,
        modifiers: [
          { id: "mod-mint", name: "Extra Mint Chutney", pricePaise: 2500 },
          { id: "mod-spicy-tk", name: "Extra Spicy Rub", pricePaise: 0 },
        ],
      },
      {
        id: "item-peri-fries",
        categoryId: "cat-small-plates",
        name: "Peri Peri Fries",
        description:
          "Golden shoestring fries dusted with fiery house peri peri seasoning and chipotle mayo.",
        pricePaise: 18000,
        image:
          "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-dip-chip", name: "Extra Chipotle Mayo", pricePaise: 3000 },
          { id: "mod-jalapeno", name: "Loaded Jalapeno Cheese", pricePaise: 7000 },
        ],
      },
      {
        id: "item-paneer-butter",
        categoryId: "cat-mains",
        name: "Paneer Butter Masala",
        description:
          "Velvety slow-simmered tomato-cashew gravy with soft paneer and charred kasuri methi.",
        pricePaise: 38000,
        image:
          "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        popular: true,
        modifiers: [
          { id: "mod-extra-paneer", name: "Extra Paneer Portion", pricePaise: 9000 },
        ],
      },
      {
        id: "item-butter-naan",
        categoryId: "cat-mains",
        name: "Butter Naan",
        description:
          "Tandoor-blistered flatbread brushed generously with cultured garlic butter.",
        pricePaise: 8500,
        image:
          "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-garlic-naan", name: "Upgrade to Garlic Naan", pricePaise: 2500 },
        ],
      },
      {
        id: "item-grilled-sandwich",
        categoryId: "cat-burgers",
        name: "Grilled Veg Sandwich",
        description:
          "Double-layered sourdough pressed with pesto, roasted zucchini, bell peppers, and mozzarella.",
        pricePaise: 27000,
        image:
          "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-side-fries", name: "Add Side Fries", pricePaise: 9000 },
          { id: "mod-extra-cheese-sw", name: "Extra Mozzarella", pricePaise: 4500 },
        ],
      },
      {
        id: "item-veg-burger",
        categoryId: "cat-burgers",
        name: "Classic Veg Burger",
        description:
          "Crispy spiced bean & herb patty, pickles, melted cheddar, crunchy slaw, toasted brioche bun.",
        pricePaise: 29000,
        image:
          "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        popular: true,
        modifiers: [
          { id: "mod-burger-fries", name: "Make it a Combo (+Fries)", pricePaise: 9000 },
          { id: "mod-burger-cheese", name: "Double Cheddar", pricePaise: 5000 },
        ],
      },
      {
        id: "item-chicken-burger",
        categoryId: "cat-burgers",
        name: "Smoked Chicken Melt",
        description:
          "Juicy grilled chicken thigh, caramelized onions, smoky paprika aioli, and house slaw.",
        pricePaise: 34000,
        image:
          "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80",
        dietary: "non_veg",
        available: true,
        modifiers: [
          { id: "mod-cb-fries", name: "Make it a Combo (+Fries)", pricePaise: 9000 },
        ],
      },
      {
        id: "item-cold-coffee",
        categoryId: "cat-beverages",
        name: "Cold Coffee",
        description:
          "Signature house dark roast blended cold with creamy milk and a hint of jaggery.",
        pricePaise: 19000,
        image:
          "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        popular: true,
        modifiers: [
          { id: "mod-oat-cc", name: "Oat Milk", pricePaise: 5000 },
          { id: "mod-shot-cc", name: "Extra Espresso Shot", pricePaise: 6000 },
        ],
      },
      {
        id: "item-iced-latte",
        categoryId: "cat-beverages",
        name: "Iced Latte",
        description:
          "Double espresso poured clean over crystal ice and chilled micro-textured milk.",
        pricePaise: 17500,
        image:
          "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-oat-latte", name: "Oat Milk", pricePaise: 5000 },
          { id: "mod-vanilla", name: "Vanilla Syrup", pricePaise: 3500 },
        ],
      },
      {
        id: "item-brownie",
        categoryId: "cat-desserts",
        name: "Chocolate Brownie",
        description:
          "Warm fudgy 70% dark chocolate walnut brownie served with salted caramel drizzle.",
        pricePaise: 21000,
        image:
          "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-icecream", name: "Add Vanilla Scoop", pricePaise: 6000 },
        ],
      },
      {
        id: "item-cheesecake",
        categoryId: "cat-desserts",
        name: "Burnt Cheesecake",
        description:
          "Basque-style creamy cheesecake with caramelized top and espresso crumb base.",
        pricePaise: 28000,
        image:
          "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
        dietary: "veg",
        available: true,
        modifiers: [
          { id: "mod-berry-cc", name: "Berry Sauce", pricePaise: 4500 },
        ],
      },
    ],
    orders: [
      {
        id: "ord-seed-101",
        orderNumber: "#TF-101",
        restaurantSlug: "the-daily-roast",
        tableCode: "T02",
        tableLabel: "Table 02",
        customerName: "Ananya",
        items: [
          {
            id: "oi-1",
            menuItemId: "item-cold-coffee",
            name: "Cold Coffee",
            unitPricePaise: 19000,
            quantity: 2,
            modifiers: [{ id: "mod-oat-cc", name: "Oat Milk", pricePaise: 5000 }],
            lineTotalPaise: 48000,
          },
          {
            id: "oi-2",
            menuItemId: "item-paneer-tikka",
            name: "Paneer Tikka",
            unitPricePaise: 32000,
            quantity: 1,
            modifiers: [],
            lineTotalPaise: 32000,
            notes: "Less oil",
          },
        ],
        subtotalPaise: 80000,
        totalPaise: 80000,
        status: "preparing",
        paymentStatus: "demo_unpaid",
        specialInstructions: "Bring coffees first please.",
        clientRequestId: "seed-101",
        createdAt: minsAgo(8),
        updatedAt: minsAgo(5),
        acceptedAt: minsAgo(7),
        preparingAt: minsAgo(5),
      },
      {
        id: "ord-seed-102",
        orderNumber: "#TF-102",
        restaurantSlug: "the-daily-roast",
        tableCode: "T05",
        tableLabel: "Table 05",
        customerName: "Rohan",
        items: [
          {
            id: "oi-3",
            menuItemId: "item-veg-burger",
            name: "Classic Veg Burger",
            unitPricePaise: 29000,
            quantity: 2,
            modifiers: [
              {
                id: "mod-burger-fries",
                name: "Make it a Combo (+Fries)",
                pricePaise: 9000,
              },
            ],
            lineTotalPaise: 76000,
          },
          {
            id: "oi-4",
            menuItemId: "item-iced-latte",
            name: "Iced Latte",
            unitPricePaise: 17500,
            quantity: 1,
            modifiers: [],
            lineTotalPaise: 17500,
          },
        ],
        subtotalPaise: 93500,
        totalPaise: 93500,
        status: "received",
        paymentStatus: "demo_unpaid",
        clientRequestId: "seed-102",
        createdAt: minsAgo(2),
        updatedAt: minsAgo(2),
      },
    ],
  };
}
