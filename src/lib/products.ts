import img1 from "@/assets/products-real/img1.png";
import img2 from "@/assets/products-real/img2.png";
import img3 from "@/assets/products-real/img3.png";
import img4 from "@/assets/products-real/img4.png";
import img5 from "@/assets/products-real/img5.png";
import img7 from "@/assets/products-real/img7.png";
import img8 from "@/assets/products-real/img8.png";
import img9 from "@/assets/products-real/img9.png";
import img10 from "@/assets/products-real/img10.png";
import img11 from "@/assets/products-real/img11.png";
import img12 from "@/assets/products-real/img12.png";
import img13 from "@/assets/products-real/img13.png";
import img14 from "@/assets/products-real/img14.png";
import img15 from "@/assets/products-real/img15.png";
import img17 from "@/assets/products-real/img17.png";
import img19 from "@/assets/products-real/img19.png";
import catSkin from "@/assets/cat-skin.jpg";
import catHair from "@/assets/cat-hair.jpg";
import catBody from "@/assets/cat-body.jpg";
import article1 from "@/assets/article-1.jpg";
import article2 from "@/assets/article-2.jpg";
import article3 from "@/assets/article-3.jpg";

// Category ids are free-form strings so new collections can be added from the
// admin dashboard. The seed data uses "skin" | "hair" | "body".
export type Category = string;

export interface ProductSize {
  label: string;
  price: number;
}

export interface Product {
  slug: string;
  name: string;
  category: Category;
  categoryLabel: string;
  price: number;
  image: string;
  short: string;
  description: string;
  benefits: string[];
  ingredients: string[];
  howToUse: string;
  suitableFor: string;
  sizes: ProductSize[];
  inStock: boolean;
  featured?: boolean;
  bestseller?: boolean;
}

export const products: Product[] = [
  // ============== SKIN CARE ==============
  {
    slug: "collagen-face-cleanser",
    name: "Collagen Face Cleanser",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 130,
    image: img1,
    short: "Gentle daily cleanser with collagen for fresh, soft, clean skin.",
    description:
      "Zeina Collagen Face Cleanser is a soft daily cleanser suitable for all skin types. It helps remove daily impurities, excess oil and residue without leaving the skin feeling dry or tight.",
    benefits: [
      "Gently cleanses the skin",
      "Suitable for daily use",
      "Helps remove impurities and excess oil",
      "Leaves skin feeling fresh and soft",
    ],
    ingredients: [
      "Collagen",
      "Aloe Vera Extract",
      "Glycerin",
      "Coconut-Derived Cleansers",
      "Chamomile Extract",
      "Vitamin E",
    ],
    howToUse:
      "Apply a small amount onto damp skin. Massage gently in circular motions, then rinse well with water. Use morning and evening.",
    suitableFor: "All skin types",
    sizes: [{ label: "150 ml", price: 130 }],
    inStock: true,
    featured: true,
    bestseller: true,
  },
  {
    slug: "tea-tree-face-cleanser",
    name: "Tea Tree Face Cleanser",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 130,
    image: img5,
    short: "Purifying cleanser with tea tree for acne-prone, oily skin.",
    description:
      "Zeina Tea Tree Face Cleanser is a gentle purifying cleanser designed for acne-prone and oily skin. It helps remove excess oil and impurities while keeping the skin soft and balanced.",
    benefits: [
      "Helps control excess oil",
      "Purifies acne-prone skin",
      "Gently cleanses without over-drying",
      "Leaves skin clean and refreshed",
    ],
    ingredients: [
      "Tea Tree Oil",
      "Aloe Vera Extract",
      "Glycerin",
      "Salicylic Acid",
      "Niacinamide",
      "Coconut-Derived Cleansers",
    ],
    howToUse:
      "Apply a small amount onto damp skin. Massage gently in circular motions, then rinse well with water. Use morning and evening.",
    suitableFor: "Oily and acne-prone skin",
    sizes: [{ label: "150 ml", price: 130 }],
    inStock: true,
  },
  {
    slug: "centella-moisturizing-cream",
    name: "Centella Moisturizing Cream",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 160,
    image: img2,
    short: "Soothing centella cream that calms and deeply hydrates the skin.",
    description:
      "Zeina Centella Moisturizing Cream is a lightweight daily moisturizer powered by centella asiatica. It calms redness, supports the skin barrier and keeps skin hydrated and comfortable all day.",
    benefits: [
      "Calms redness and irritation",
      "Deeply hydrates the skin",
      "Supports the skin barrier",
      "Lightweight, non-greasy finish",
    ],
    ingredients: [
      "Centella Asiatica",
      "Hyaluronic Acid",
      "Glycerin",
      "Shea Butter",
      "Panthenol",
      "Vitamin E",
    ],
    howToUse:
      "Apply a small amount to clean skin morning and evening. Massage gently until fully absorbed.",
    suitableFor: "All skin types, especially sensitive skin",
    sizes: [{ label: "50 g", price: 160 }],
    inStock: true,
  },
  {
    slug: "niacinamide-serum",
    name: "Niacinamide Serum",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 180,
    image: img4,
    short: "Balancing serum that refines pores and evens skin tone.",
    description:
      "Zeina Niacinamide Serum helps control excess oil, minimize the look of pores and even out skin tone for a smoother, clearer complexion.",
    benefits: [
      "Minimizes the look of pores",
      "Controls excess oil",
      "Evens skin tone",
      "Improves skin texture",
    ],
    ingredients: ["Niacinamide", "Zinc PCA", "Hyaluronic Acid", "Aloe Vera Extract", "Glycerin"],
    howToUse:
      "Apply a few drops to clean skin morning and evening before moisturizer. Avoid the eye area.",
    suitableFor: "Oily and combination skin",
    sizes: [{ label: "30 ml", price: 180 }],
    inStock: true,
    bestseller: true,
  },
  {
    slug: "hyaluronic-collagen-serum",
    name: "Hyaluronic Acid + Collagen Serum",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 260,
    image: img19,
    short: "Plumping serum that hydrates and refreshes tired skin.",
    description:
      "Zeina Hyaluronic Acid + Collagen Serum delivers intense hydration to plump and refresh the skin, leaving it soft, supple and visibly revitalized.",
    benefits: [
      "Intensely hydrates the skin",
      "Plumps and smooths fine lines",
      "Boosts skin elasticity",
      "Leaves skin soft and supple",
    ],
    ingredients: ["Hyaluronic Acid", "Collagen", "Glycerin", "Panthenol", "Vitamin E"],
    howToUse:
      "Apply a few drops to clean, slightly damp skin morning and evening. Follow with moisturizer.",
    suitableFor: "All skin types, especially dry skin",
    sizes: [{ label: "30 ml", price: 260 }],
    inStock: true,
    featured: true,
  },
  {
    slug: "sunscreen-spf50",
    name: "Sunscreen SPF50+",
    category: "skin",
    categoryLabel: "Skin Care",
    price: 180,
    image: img15,
    short: "Lightweight broad-spectrum SPF50+ daily sun protection.",
    description:
      "Zeina Sunscreen SPF50+ offers broad-spectrum protection against UVA and UVB rays in a lightweight, non-greasy formula that sits well under makeup.",
    benefits: [
      "Broad-spectrum SPF50+ protection",
      "Lightweight, non-greasy finish",
      "Sits well under makeup",
      "Helps prevent dark spots",
    ],
    ingredients: [
      "Zinc Oxide",
      "Caprylic/Capric Triglyceride",
      "Niacinamide",
      "Aloe Vera Extract",
      "Glycerin",
      "Vitamin E",
    ],
    howToUse:
      "Apply generously as the last step of your morning routine. Reapply every 2 hours when exposed to the sun.",
    suitableFor: "All skin types",
    sizes: [{ label: "50 ml", price: 180 }],
    inStock: true,
    featured: true,
  },
  {
    slug: "collagen-scrub",
    name: "Collagen Face Scrub",
    category: "skin",
    categoryLabel: "Skin Care",
    short: "Gentle exfoliating scrub for smooth, renewed skin.",
    price: 90,
    image: img12,
    description:
      "Zeina Collagen Face Scrub gently buffs away dead skin cells to reveal a smoother, brighter complexion while collagen keeps the skin soft.",
    benefits: [
      "Gently exfoliates dead skin cells",
      "Reveals smoother, brighter skin",
      "Unclogs pores",
      "Leaves skin soft and renewed",
    ],
    ingredients: ["Collagen", "Sugar Granules", "Aloe Vera Extract", "Glycerin", "Vitamin E"],
    howToUse:
      "Apply to damp skin and massage gently in circular motions. Rinse well. Use 1–2 times per week.",
    suitableFor: "All skin types",
    sizes: [{ label: "100 g", price: 90 }],
    inStock: true,
  },

  // ============== HAIR CARE ==============
  {
    slug: "sulphate-free-shampoo",
    name: "Sulphate-Free Shampoo",
    category: "hair",
    categoryLabel: "Hair Care",
    price: 150,
    image: img17,
    short: "Gentle sulphate-free shampoo with panthenol and aloe vera.",
    description:
      "Zeina Sulphate-Free Shampoo cleanses the hair and scalp gently without harsh sulphates. Enriched with panthenol and aloe vera, it leaves hair soft, hydrated and full of life.",
    benefits: [
      "Sulphate-free gentle cleansing",
      "Hydrates hair and scalp",
      "Reduces frizz",
      "Safe for color-treated hair",
    ],
    ingredients: ["Panthenol", "Aloe Vera Gel", "Glycerin", "Coconut-Derived Cleansers", "Vitamin E"],
    howToUse:
      "Apply to wet hair, massage gently into the scalp, then rinse thoroughly. Repeat if needed.",
    suitableFor: "All hair types, including color-treated hair",
    sizes: [
      { label: "220 ml", price: 150 },
      { label: "500 ml", price: 250 },
    ],
    inStock: true,
    featured: true,
    bestseller: true,
  },
  {
    slug: "argan-conditioner",
    name: "Argan Hair Conditioner",
    category: "hair",
    categoryLabel: "Hair Care",
    price: 130,
    image: img9,
    short: "Nourishing argan conditioner for soft, manageable hair.",
    description:
      "Zeina Argan Hair Conditioner deeply nourishes and detangles the hair, leaving it soft, smooth and easy to manage with the richness of argan oil.",
    benefits: [
      "Deeply nourishes the hair",
      "Detangles and smooths",
      "Reduces frizz",
      "Adds softness and shine",
    ],
    ingredients: ["Argan Oil", "Panthenol", "Glycerin", "Shea Butter", "Aloe Vera Extract"],
    howToUse:
      "After shampooing, apply to mid-lengths and ends. Leave for 2–3 minutes, then rinse well.",
    suitableFor: "All hair types, especially dry hair",
    sizes: [
      { label: "220 ml", price: 130 },
      { label: "500 ml", price: 200 },
    ],
    inStock: true,
  },
  {
    slug: "glow-hair-serum",
    name: "Glow Hair Serum",
    category: "hair",
    categoryLabel: "Hair Care",
    price: 150,
    image: img3,
    short: "Lightweight serum for shiny, frizz-free, glowing hair.",
    description:
      "Zeina Glow Hair Serum tames frizz and adds instant shine without weighing the hair down. Perfect to finish a blow dry or smooth flyaways on the go.",
    benefits: [
      "Adds instant shine",
      "Tames frizz and flyaways",
      "Lightweight, non-greasy",
      "Protects against heat styling",
    ],
    ingredients: ["Argan Oil", "Jojoba Oil", "Vitamin E", "Silk Amino Acids"],
    howToUse:
      "Apply a few drops to damp or dry hair, focusing on mid-lengths and ends. Do not rinse.",
    suitableFor: "All hair types",
    sizes: [
      { label: "30 ml", price: 150 },
      { label: "50 ml", price: 200 },
    ],
    inStock: true,
    bestseller: true,
  },
  {
    slug: "anti-hair-loss-serum",
    name: "Anti-Hair Loss Serum",
    category: "hair",
    categoryLabel: "Hair Care",
    price: 210,
    image: img13,
    short: "Scalp serum that strengthens roots and supports growth.",
    description:
      "Zeina Anti-Hair Loss Serum is a targeted scalp treatment that helps strengthen hair roots, reduce shedding and support healthy hair growth.",
    benefits: [
      "Helps reduce hair shedding",
      "Strengthens hair roots",
      "Supports healthy growth",
      "Nourishes the scalp",
    ],
    ingredients: ["Biotin", "Caffeine", "Panthenol", "Rosemary Extract", "Niacinamide"],
    howToUse:
      "Apply to a clean, dry or damp scalp. Massage gently with fingertips. Use daily. Do not rinse.",
    suitableFor: "Thinning and weak hair",
    sizes: [{ label: "30 ml", price: 210 }],
    inStock: true,
  },

  // ============== BODY CARE ==============
  {
    slug: "roll-on-deodorant",
    name: "Natural Roll-On Deodorant",
    category: "body",
    categoryLabel: "Body Care",
    price: 100,
    image: img10,
    short: "Gentle, long-lasting roll-on deodorant for sensitive skin.",
    description:
      "Zeina Natural Roll-On Deodorant offers long-lasting freshness while being gentle on sensitive underarm skin, without harsh aluminium salts.",
    benefits: [
      "Long-lasting freshness",
      "Gentle on sensitive skin",
      "Non-sticky, fast-drying",
      "Aluminium-salt free",
    ],
    ingredients: [
      "Zinc Oxide",
      "Caprylic/Capric Triglyceride",
      "Aqua",
      "Coconut Oil",
      "Aloe Vera Extract",
      "Glycerin",
    ],
    howToUse:
      "Use on clean, dry skin. Apply a thin, even layer to underarms. Reapply only after cleansing if needed.",
    suitableFor: "All skin types",
    sizes: [{ label: "50 ml", price: 100 }],
    inStock: true,
    bestseller: true,
  },
  {
    slug: "eyelashes-eyebrows-serum",
    name: "Eyelashes & Eyebrows Serum",
    category: "body",
    categoryLabel: "Body Care",
    price: 130,
    image: catSkin,
    short: "Conditioning serum for fuller-looking lashes and brows.",
    description:
      "Zeina Eyelashes & Eyebrows Serum conditions and nourishes lashes and brows, helping them appear fuller, healthier and more defined over time.",
    benefits: [
      "Conditions lashes and brows",
      "Helps lashes appear fuller",
      "Nourishes hair follicles",
      "Precise applicator brush",
    ],
    ingredients: ["Biotin", "Castor Oil", "Panthenol", "Vitamin E", "Peptides"],
    howToUse:
      "Apply once daily to clean, dry lashes and brows using the applicator brush. Use consistently for best results.",
    suitableFor: "Sparse lashes and brows",
    sizes: [{ label: "10 ml", price: 130 }],
    inStock: true,
  },
  {
    slug: "nail-nourishing-serum",
    name: "Nail Nourishing Serum",
    category: "body",
    categoryLabel: "Body Care",
    price: 120,
    image: img14,
    short: "Strengthens, lengthens and protects natural nails.",
    description:
      "Zeina Nail Nourishing Serum is a daily nail treatment designed to strengthen and help nails appear longer and healthier.",
    benefits: [
      "Helps strengthen brittle nails",
      "Supports nail length appearance",
      "Nourishes cuticles",
      "Easy applicator brush",
    ],
    ingredients: ["Biotin", "Vitamin E", "Sweet Almond Oil", "Argan Oil", "Jojoba Oil", "Keratin"],
    howToUse: "Apply directly to clean nails and cuticles once daily. Allow to absorb fully.",
    suitableFor: "Brittle and weak nails",
    sizes: [{ label: "5 ml", price: 120 }],
    inStock: true,
  },
  {
    slug: "hand-therapy-cream",
    name: "Hand Therapy Cream",
    category: "body",
    categoryLabel: "Body Care",
    price: 125,
    image: img7,
    short: "Rich hand cream that softens and protects dry hands.",
    description:
      "Zeina Hand Therapy Cream is a rich yet fast-absorbing cream that deeply nourishes dry hands, leaving them soft, smooth and protected.",
    benefits: [
      "Deeply nourishes dry hands",
      "Fast-absorbing, non-greasy",
      "Softens rough skin",
      "Protects the skin barrier",
    ],
    ingredients: ["Shea Butter", "Glycerin", "Sweet Almond Oil", "Vitamin E", "Panthenol"],
    howToUse: "Massage a small amount into hands as often as needed, especially after washing.",
    suitableFor: "Dry and rough hands",
    sizes: [{ label: "60 ml", price: 125 }],
    inStock: true,
  },
  {
    slug: "foot-therapy-cream",
    name: "Foot Therapy Cream",
    category: "body",
    categoryLabel: "Body Care",
    price: 125,
    image: img11,
    short: "Intensive cream that softens cracked heels and dry feet.",
    description:
      "Zeina Foot Therapy Cream is an intensive treatment that softens cracked heels and rough skin, leaving feet smooth and comfortable.",
    benefits: [
      "Softens cracked heels",
      "Intensely moisturizes dry feet",
      "Smooths rough skin",
      "Soothes tired feet",
    ],
    ingredients: ["Urea", "Shea Butter", "Glycerin", "Coconut Oil", "Vitamin E"],
    howToUse:
      "Massage into clean, dry feet, focusing on heels and rough areas. Use daily, ideally before bed.",
    suitableFor: "Dry and cracked feet",
    sizes: [{ label: "50 g", price: 125 }],
    inStock: true,
  },
  {
    slug: "lip-therapy-balm",
    name: "Lip Therapy Balm",
    category: "body",
    categoryLabel: "Body Care",
    price: 50,
    image: img8,
    short: "Nourishing balm for soft, hydrated, healthy lips.",
    description:
      "Zeina Lip Therapy Balm soothes and hydrates dry, chapped lips with a blend of nourishing butters and oils for lasting softness.",
    benefits: [
      "Hydrates dry, chapped lips",
      "Soothes and softens",
      "Long-lasting comfort",
      "Lightweight, non-sticky",
    ],
    ingredients: ["Shea Butter", "Beeswax", "Sweet Almond Oil", "Vitamin E", "Coconut Oil"],
    howToUse: "Apply to lips as often as needed throughout the day.",
    suitableFor: "Dry and chapped lips",
    sizes: [{ label: "10 g", price: 50 }],
    inStock: true,
  },
];

export interface CategoryInfo {
  id: Category;
  label: string;
  description: string;
  image: string;
}

export const categories: CategoryInfo[] = [
  {
    id: "skin",
    label: "Skin Care",
    description: "Daily rituals for a calm, radiant complexion.",
    image: catSkin,
  },
  {
    id: "hair",
    label: "Hair Care",
    description: "Botanical care for healthy, lustrous hair.",
    image: catHair,
  },
  {
    id: "body",
    label: "Body Care",
    description: "Soft, nourished skin from head to toe.",
    image: catBody,
  },
];

export interface Review {
  id: string;
  name: string;
  rating: number;
  text: string;
}

export const reviews: Review[] = [
  {
    id: "rev-1",
    name: "Layla M.",
    rating: 5,
    text: "The Centella Cream transformed my skin in two weeks — it feels softer and looks visibly calmer.",
  },
  {
    id: "rev-2",
    name: "Sara K.",
    rating: 5,
    text: "I love the Glow Hair Serum — my hair is shinier and so much less frizzy after blow drying.",
  },
  {
    id: "rev-3",
    name: "Noor A.",
    rating: 5,
    text: "Beautiful packaging and even more beautiful products. The Hand Therapy Cream is a daily must.",
  },
];

export const articles = [
  {
    slug: "choose-cleanser",
    title: "How to choose the right cleanser for your skin type",
    excerpt: "A short guide to finding the gentle, effective cleanser that truly suits your skin.",
    image: article1,
    tag: "Skin Tips",
    readTime: "4 min read",
    content: [
      "Choosing the right cleanser is the first — and most important — step of any natural skincare ritual. The wrong formula can leave skin tight, dry or unbalanced, while the right one gently lifts impurities without stripping the skin's protective barrier.",
      "For oily or acne-prone skin, look for purifying cleansers with tea tree, salicylic acid or niacinamide. They help control excess oil while keeping the skin soft.",
      "For dry or sensitive skin, choose creamy, hydrating cleansers with collagen, aloe vera and glycerin. They cleanse softly and leave skin feeling smooth and comfortable.",
      "For combination skin, a balanced daily cleanser with mild plant-based surfactants works best. Use lukewarm water, massage gently for 30 seconds, and follow with a moisturizer to lock hydration in.",
    ],
  },
  {
    slug: "natural-glow",
    title: "Natural routines for everyday glowing skin",
    excerpt: "Simple, slow rituals using natural ingredients to bring out your skin's own glow.",
    image: article2,
    tag: "Rituals",
    readTime: "5 min read",
    content: [
      "Glowing skin is built one quiet ritual at a time. The goal isn't a complicated routine but a few thoughtful steps repeated daily with care.",
      "Begin with a gentle cleanse morning and evening to remove buildup. Follow with a hydrating serum like hyaluronic acid + collagen to plump and refresh the skin.",
      "A lightweight moisturizer with centella or shea butter seals everything in. Finish your morning with SPF50+ — sun protection is the single most powerful glow step you can add.",
      "Once a week, gently exfoliate with a sugar-based scrub to renew the surface of the skin. Be kind, be consistent — the glow will follow.",
    ],
  },
  {
    slug: "body-care",
    title: "Simple body care tips using natural products",
    excerpt: "How to build a calming body care ritual that feels like self-care, not a chore.",
    image: article3,
    tag: "Body",
    readTime: "3 min read",
    content: [
      "Body care is more than a step — it's a moment to slow down. A few minutes of intentional care can transform your skin and your mood.",
      "After every shower, apply body lotion to slightly damp skin to lock in moisture. For very dry areas like elbows, hands and feet, layer with a richer therapy cream.",
      "Don't forget the small rituals: a nail nourishing serum at bedtime, a lip balm on your nightstand, a roll-on deodorant that respects your skin. Small, kind, daily.",
    ],
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);
