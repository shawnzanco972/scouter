# Core Data Models

The platform must track extensive product details to enable accurate decision-making for high-margin e-commerce.

## Product Entity
When an agent pushes a product, it must conform to (or partially fill) this schema:

- `id`: UUID
- `productName`: String
- `category`: String
- `description`: Text
- `sourcingStrategy`: Enum ['Fast_Dropship', 'MOQ_Required', 'Hybrid']
- `status`: Enum ['Pending_Review', 'Approved_For_Testing', 'Rejected', 'Scaling']

**Supplier & Logistics Data:**
- `supplierName`: String
- `supplierUrl`: String
- `unitWeightGrams`: Integer (Crucial for shipping cost calculations)
- `packagingDetails`: String (OEM options, white-label availability)
- `moqThreshold`: Integer (Minimum order quantity if applicable)
- `shippingTimeDays`: Integer (Expected delivery time to target market)

**Financial & Market Data:**
- `costOfGoodsSold`: Float (Unit cost)
- `targetRetailPrice`: Float 
- `estimatedCPA`: Float (Estimated Cost Per Acquisition via ad spend)
- `netMarginPotential`: Float (Calculated: Retail - COGS - CPA)
- `competitorCount`: Integer
- `seasonality`: Enum ['Evergreen', 'Q1_Q2', 'Q3_Q4', 'Holiday_Specific']