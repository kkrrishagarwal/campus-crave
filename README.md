# CampusCrave — College Food Delivery Foundation

An original Indian college-focused food delivery prototype built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui-style primitives, Lucide React, Zustand, Zod, and optional Supabase integration with automatic local demo-mode fallback.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling & UI:** Tailwind CSS + shadcn/ui-style components + Lucide React
- **State Management:** Zustand (`persist` middleware with `localStorage`)
- **Validation:** Zod (`src/lib/schemas/*`)
- **Backend (Optional):** Supabase (`@supabase/supabase-js`) with automatic local demo-mode fallback when credentials are not set

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx                        # Root layout + AppShell
│   ├── globals.css                       # Tailwind + theme CSS variables
│   ├── error.tsx                         # Global error boundary
│   ├── loading.tsx                       # Global loading skeleton
│   ├── not-found.tsx                     # 404 fallback
│   ├── page.tsx                          # Home (/)
│   ├── restaurants/
│   │   ├── page.tsx                      # Restaurants listing (/restaurants)
│   │   └── [id]/page.tsx                 # Restaurant details & menu (/restaurants/[id])
│   ├── cart/page.tsx                     # Cart (/cart)
│   ├── checkout/page.tsx                 # Checkout with Zod validation (/checkout)
│   ├── orders/
│   │   ├── page.tsx                      # Order history (/orders)
│   │   └── [id]/
│   │       ├── confirmation/page.tsx     # Order confirmation (/orders/[id]/confirmation)
│   │       └── track/page.tsx            # Order tracking (/orders/[id]/track)
│   └── profile/page.tsx                  # Student profile (/profile)
├── components/
│   ├── ui/                               # Reusable UI primitives
│   ├── layout/                           # Navbar, Footer, AppShell
│   ├── common/                           # EmptyState, ErrorState, StatusBadge
│   └── restaurants/                      # RestaurantCard, MenuItemRow, client views
├── lib/
│   ├── env.ts                            # Zod-validated environment configuration
│   ├── utils.ts                          # cn(), formatINR(), formatDateTime()
│   ├── supabase/                         # Browser & server Supabase clients
│   ├── schemas/                          # Zod schemas for checkout and profile
│   └── data/                             # Seed data & repository abstraction
├── store/
│   └── use-app-store.ts                  # Zustand store (cart, orders, profile)
└── types/
    └── index.ts                          # Core domain TypeScript interfaces
```

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**

   Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are left empty, the app automatically runs in **Demo Mode** using seeded campus restaurants and `localStorage` persistence.

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

4. **Production build check**

   ```bash
   npm run build
   ```
