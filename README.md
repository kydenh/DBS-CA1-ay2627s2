# HydroMax Shop (ST0525 CA1)

Online bottle shop built with Node.js, Express and PostgreSQL. CA1 adds product reviews, nested comments and an admin sales order summary dashboard.

## Setup

1. Create a PostgreSQL database named `ecommerce`.
2. In pgAdmin, run these files from `ecommerce/` in order:
   1. `CreateDbTable.sql`
   2. `SeedData.sql`
   3. `CreateReviewCommentTables.sql` (drops and recreates the review and comment tables)
   4. `functions_&_stored_procedures.sql`
3. Copy `ecommerce/.env.example` to `ecommerce/.env` and fill in your values.
4. Install and start:

       cd ecommerce
       npm install
       npm start

5. Open http://localhost:3000 (or the port you set).

## Pages

| Page | Address |
|---|---|
| Login | `/auth/login` |
| Products, with reviews and comments | `/product/retrieve` |
| My reviews | `/review/retrieve/all` |
| Create, update, delete review | `/review/create`, `/review/update`, `/review/delete` |
| Admin sales order summary | `/admin/dashboard/salesOrderSummary` |
