# StockWise: inventory system demo

A working demo of an inventory system for small and medium businesses: **cafés, restaurants, hotels, supermarkets and warehouses/distributors**.

**This is a demo.** All data is sample data, and any changes you make are saved only in your own browser (localStorage). Nothing is sent to a server.

## Demo logins

| Role | Username | PIN | Can do |
|---|---|---|---|
| Admin / owner | `owner` | `1234` | Everything, including Staff & access and Settings |
| Manager (staff) | `manager` | `2222` | Sell, stock, products, menu, reorder, reports (no cost/profit figures) |
| Staff | `staff` | `0000` | Sell and stock in/out only |

The logins in this demo only **show** how roles and access work. They run in the browser and are not real security. The full version uses secure server-side accounts.

## What you can try

- **Staff & access** (admin): add staff, set PINs, choose exactly what each person can do, disable or delete accounts
- **Menu photos:** add a photo to any menu item or product from a computer or a phone camera
- **Reports:** today, yesterday, this week, last 7 days, this month, last month or a custom range, exported as a clean **Excel (.xlsx)** file with Summary, Sales by item, Daily sales, Sales log, Stock movements and Stock on hand sheets
- **Settings** (admin): business logo, **"Use this device's country"** to pick currency and number format automatically, any world currency, tax name and rate

- **Dashboard:** stock value, 7-day sales, top sellers, low stock, expiring items, slow movers
- **Sell:** record a sale and stock is deducted automatically (for cafés and restaurants, every ingredient in the recipe is deducted)
- **Products:** add and edit products with SKU, barcode, cost and selling price, reorder level, supplier, bin location and expiry. Search, filter and export to CSV.
- **Stock in / out:** deliveries, issues to departments, waste/damage, stock counts, with full movement history
- **Menu & recipes** (cafés and restaurants): cost per dish, food-cost %, how many you can still make
- **Reorder:** low-stock items grouped by supplier, suggested quantities, copy order text, mark as received
- **Settings:** any currency, number/date format and tax (VAT, GST, sales tax), included or added at checkout

Switch between business types with **"Demo business"** at the top.

## Run it

It's plain HTML, CSS and JavaScript, with no build step. Open `index.html` in a browser, or host the folder on any static host (for example GitHub Pages).

## Full version

The full product adds secure staff logins with roles, multiple branches, cloud database and backups, barcode scanning with the phone camera, purchase orders, and setup and support.
