import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

function computeMargin(retail: number, cogs: number, cpa: number) {
  return Number((retail - cogs - cpa).toFixed(2));
}

const url = (process.env.DATABASE_URL ?? "file:./prisma/dev.db").replace(/^file:/, "");
const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

const mocks = [
  {
    productName: "Aurora LED Sunset Lamp",
    category: "Home Decor",
    description: "Trendy sunset projector lamp with remote and 16 RGB modes.",
    sourcingStrategy: "Fast_Dropship",
    status: "Approved_For_Testing",
    supplierName: "Shenzhen Lumi Co",
    supplierUrl: "https://example.com/lumi",
    unitWeightGrams: 420,
    packagingDetails: "Plain brown box, 18x18x10cm",
    moqThreshold: 0,
    shippingTimeDays: 9,
    costOfGoodsSold: 6.5,
    targetRetailPrice: 34.99,
    estimatedCPA: 9.0,
    competitorCount: 12,
    seasonality: "Evergreen",
    supplierRegion: "CN_Overseas",
    packagingType: "Neutral_Outer_Packaging",
    currency: "USD",
    agentHandoffStatus: "Not_Sent",
  },
  {
    productName: "EverGrip Silicone Grip Socks",
    category: "Apparel",
    description: "Premium pilates grip socks, custom branding available.",
    sourcingStrategy: "MOQ_Required",
    status: "Scaling",
    supplierName: "Istanbul Textiles Ltd",
    supplierUrl: "https://example.com/istanbul",
    unitWeightGrams: 80,
    packagingDetails: "Custom hangtag + poly bag",
    moqThreshold: 500,
    shippingTimeDays: 14,
    costOfGoodsSold: 2.1,
    targetRetailPrice: 22.0,
    estimatedCPA: 6.5,
    competitorCount: 4,
    seasonality: "Evergreen",
    supplierRegion: "EU_Domestic",
    packagingType: "Custom_Branded",
    currency: "USD",
    agentHandoffStatus: "Storefront_Built",
  },
  {
    productName: "QuickClip Magnetic Phone Mount",
    category: "Auto Accessories",
    description: "Domestic US-warehoused magnetic vent phone mount.",
    sourcingStrategy: "Fast_Dropship",
    status: "Pending_Review",
    supplierName: "Pacific Fulfillment USA",
    supplierUrl: "https://example.com/pacific",
    unitWeightGrams: 110,
    packagingDetails: "Retail-ready clamshell",
    moqThreshold: 0,
    shippingTimeDays: 3,
    costOfGoodsSold: 4.0,
    targetRetailPrice: 19.99,
    estimatedCPA: 7.0,
    competitorCount: 30,
    seasonality: "Evergreen",
    supplierRegion: "US_Domestic",
    packagingType: "Standard_Marketplace",
    currency: "USD",
    agentHandoffStatus: "Not_Sent",
  },
  {
    productName: "Glacier Ice Roller",
    category: "Beauty",
    description: "Facial ice roller, Q3 viral on TikTok last year.",
    sourcingStrategy: "Hybrid",
    status: "Approved_For_Testing",
    supplierName: "Guangzhou Beauty Mfg",
    supplierUrl: "https://example.com/gz-beauty",
    unitWeightGrams: 260,
    packagingDetails: "White-label box available at 200 MOQ",
    moqThreshold: 200,
    shippingTimeDays: 21,
    costOfGoodsSold: 1.8,
    targetRetailPrice: 24.99,
    estimatedCPA: 8.5,
    competitorCount: 18,
    seasonality: "Q3_Q4",
    supplierRegion: "CN_Overseas",
    packagingType: "Custom_Branded",
    currency: "USD",
    agentHandoffStatus: "Sent_To_Copy_Agent",
  },
  {
    productName: "HolidayGlow Pre-Lit Wreath",
    category: "Seasonal",
    description: "Battery-powered pre-lit wreath, holiday seasonal.",
    sourcingStrategy: "MOQ_Required",
    status: "Rejected",
    supplierName: "Yiwu Festive Goods",
    supplierUrl: "https://example.com/yiwu",
    unitWeightGrams: 1500,
    packagingDetails: "Bulky — increased shipping cost concern",
    moqThreshold: 1000,
    shippingTimeDays: 28,
    costOfGoodsSold: 11.0,
    targetRetailPrice: 39.99,
    estimatedCPA: 14.0,
    competitorCount: 50,
    seasonality: "Holiday_Specific",
    supplierRegion: "CN_Overseas",
    packagingType: "Standard_Marketplace",
    currency: "USD",
    agentHandoffStatus: "Not_Sent",
  },
];

async function main() {
  await prisma.product.deleteMany();
  for (const m of mocks) {
    await prisma.product.create({
      data: {
        ...m,
        netMarginPotential: computeMargin(
          m.targetRetailPrice,
          m.costOfGoodsSold,
          m.estimatedCPA,
        ),
      },
    });
  }
  const n = await prisma.product.count();
  console.log(`Seeded ${n} products.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
