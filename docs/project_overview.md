# Product Discovery Platform: Project Overview

## Core Objective
Build a visual, plug-and-play web platform designed to ingest, evaluate, and display potential e-commerce products. The system acts as a central control hub for an agentic workflow, allowing the user to seamlessly spot winning products for fast dropshipping or eventual MOQ (Minimum Order Quantity) bulk ordering. 

## The Workflow
1. **Agentic Ingestion (Future State):** External AI agents will scrape suppliers, competitor ad libraries, and trends, sending structured data to this platform via API.
2. **Visual Evaluation (Current Scope):** The platform displays this data in a rich dashboard, highlighting crucial logistical and financial metrics.
3. **Execution (Future State):** Approved products will be routed to automated pipelines to generate landing pages, media, copy, and ad campaigns.

## Key System Requirements
- **Plug-and-Play Architecture:** The backend must be heavily modular, utilizing standard REST APIs or webhooks so new AI agents can easily push data in, or pull data out for marketing tasks.
- **Dual-Strategy Sourcing:** The UI must easily differentiate between "Fast Dropshipping" suppliers (place order -> ship to customer -> collect margin) and "MOQ Potential" products for scaling.
- **Margin-First Focus:** UI must highlight the expected margin *after* estimated ad spend and goods cost.