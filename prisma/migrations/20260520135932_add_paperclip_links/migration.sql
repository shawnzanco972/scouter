-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sourcingStrategy" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending_Review',
    "supplierName" TEXT NOT NULL,
    "supplierUrl" TEXT NOT NULL,
    "unitWeightGrams" INTEGER NOT NULL,
    "packagingDetails" TEXT NOT NULL,
    "moqThreshold" INTEGER NOT NULL DEFAULT 0,
    "shippingTimeDays" INTEGER NOT NULL,
    "costOfGoodsSold" REAL NOT NULL,
    "targetRetailPrice" REAL NOT NULL,
    "estimatedCPA" REAL NOT NULL DEFAULT 0,
    "netMarginPotential" REAL NOT NULL,
    "competitorCount" INTEGER NOT NULL DEFAULT 0,
    "seasonality" TEXT NOT NULL DEFAULT 'Evergreen',
    "supplierRegion" TEXT NOT NULL DEFAULT 'Other',
    "packagingType" TEXT NOT NULL DEFAULT 'Standard_Marketplace',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "agentHandoffStatus" TEXT NOT NULL DEFAULT 'Not_Sent',
    "paperclipIssueIds" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Product" ("agentHandoffStatus", "category", "competitorCount", "costOfGoodsSold", "createdAt", "currency", "description", "estimatedCPA", "id", "moqThreshold", "netMarginPotential", "packagingDetails", "packagingType", "productName", "seasonality", "shippingTimeDays", "sourcingStrategy", "status", "supplierName", "supplierRegion", "supplierUrl", "targetRetailPrice", "unitWeightGrams", "updatedAt") SELECT "agentHandoffStatus", "category", "competitorCount", "costOfGoodsSold", "createdAt", "currency", "description", "estimatedCPA", "id", "moqThreshold", "netMarginPotential", "packagingDetails", "packagingType", "productName", "seasonality", "shippingTimeDays", "sourcingStrategy", "status", "supplierName", "supplierRegion", "supplierUrl", "targetRetailPrice", "unitWeightGrams", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
