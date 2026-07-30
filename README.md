# MOMAYAZ — AI-Powered E-Commerce Platform

> Smart tech store for the Moroccan market — built with the MEAN stack, powered by AI.

[![Angular](https://img.shields.io/badge/Angular-17-DD0031?logo=angular)](https://angular.io/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## Overview

**MOMAYAZ** is a full-stack e-commerce platform specialized in tech products — smartphones, laptops, PCs, and accessories — designed for the Moroccan market. It features a custom-built admin CMS, a real-time analytics dashboard with geolocation, multilingual support (Arabic / French / English), WhatsApp-based checkout, and an **AI chatbot powered by RAG** (Retrieval-Augmented Generation) that understands natural language queries and recommends products from the live inventory.

The entire stack is custom code — no WordPress, no Shopify. Built from scratch for performance, scalability, and the specific needs of Moroccan e-commerce.

---

## Features

### Storefront
- Browse products by category, brand, and type with advanced filters
- Full-text search with instant results
- Responsive product cards with lazy-loaded images
- Detailed product pages with image gallery and zoom
- Shopping cart persisted in localStorage
- **WhatsApp checkout** — one click sends a formatted order to the store via WhatsApp

### AI Chatbot (RAG)
- Powered by **Groq API** with `llama-3.3-70b-versatile`
- **Semantic search** using 384-dimensional vector embeddings — finds products by meaning, not just keywords
- Handles natural language queries in Arabic, French, and English
- Filters by price (e.g., *"under 3000 MAD"*), specs (e.g., *"16GB RAM"*), and intent
- Chat history persistence
- Floating widget available on every page

### Admin Dashboard
- **Product Management** — full CRUD, up to 10 images per product, auto-compression via Sharp
- **Category / Brand / Sort Management** — multilingual CRUD with icons
- **Offer Management** — promotional bundles: `Bundle_Offers`, `Day_Deal`, `Big_Save`
- **General Settings** — website identity, contact info, store location on map
- **Member Management** — create and manage multiple admin accounts
- **Analytics Dashboard:**
  - Real-time visitor tracking with IP-based geolocation
  - Interactive OpenLayers map showing visitor cities and countries
  - Monthly views, buy-clicks, and cart-additions per product
  - Conversion rate metrics
  - Top viewed / bought / carted products (Chart.js)

### Internationalization
- Full i18n support: **Arabic (RTL)**, **French**, **English**
- Instant language switching without page reload
- Product names, categories, and UI fully translated

### Performance & Security
- **9+ database indexes** for instant queries
- **In-memory caching** — 80–90% reduction in DB queries for hot data
- **Gzip compression** — 60–80% smaller responses
- **MongoDB connection pooling** (`maxPoolSize: 10`)
- **Async geolocation tracking** — API response ~10ms vs ~300ms synchronous
- **Image optimization** — Sharp compresses all uploaded images automatically
- **Rate limiting** — 1000 req/15 min globally, 30 req/min on the chat endpoint
- **JWT authentication** with bcrypt password hashing
- Route guards protecting all admin dashboard routes

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | Angular 17 |
| UI Libraries | PrimeNG 17, Angular Material 17, Bootstrap 5, TailwindCSS 3 |
| Reactive State | RxJS |
| Charting | Chart.js 4 + chartjs-chart-geo |
| Maps | OpenLayers 10 |
| Backend | Node.js + Express 5 |
| Database | MongoDB + Mongoose 8 |
| Authentication | JWT + bcrypt |
| File Uploads | Multer 2 + Sharp 0.34 |
| AI / LLM | Groq SDK (Llama 3.3-70b) |
| Caching | node-cache |
| Compression | gzip middleware |
| Rate Limiting | express-rate-limit |

---

## Project Structure

```
MOMAYAZ/
├── backend/
│   ├── config/
│   │   ├── connect.js          # MongoDB connection + auto-seeding
│   │   ├── cache.js            # In-memory cache layer
│   │   ├── multer.js           # File upload config
│   │   ├── asyncTracking.js    # Background geolocation tracker
│   │   └── queryHelpers.js     # Optimized DB query helpers
│   ├── middleware/
│   │   └── auth.js             # JWT verification middleware
│   ├── models/                 # Mongoose schemas (Product, Category, Brand, …)
│   ├── routes/                 # Express routers (product, chat, admin, …)
│   ├── scripts/
│   │   └── generate-embeddings.js   # RAG: generates 384-dim vectors for products
│   ├── uploads/                # Served static images
│   └── server.js
│
└── frontend/
    └── src/
        ├── app/
        │   ├── components/
        │   │   ├── features/
        │   │   │   ├── auth/           # Login + protected dashboard
        │   │   │   │   └── dashboard/  # All admin panels + analytics
        │   │   │   ├── home/           # Public homepage
        │   │   │   └── products/       # Product list + detail
        │   │   └── layout/             # Header, sidebar, footer, chat widget
        │   ├── core/
        │   │   ├── services/           # API services, cart, auth, language
        │   │   ├── interceptors/       # JWT attachment
        │   │   └── guards/             # Auth route protection
        │   └── shared/                 # Reusable components, pipes
        └── assets/
            └── i18n/                   # AR / FR / EN translation files
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)
- Angular CLI 17 (`npm i -g @angular/cli@17`)

### Backend

```bash
cd backend
npm install

# Create your .env file
cp .env.example .env   # or create manually (see below)

npm run dev            # development (nodemon)
npm start              # production
```

**Backend environment variables (`.env`):**
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/MOMAYAZ_DATABASE
JWT_SECRET=your_jwt_secret_here
DEFAULT_ADMIN_USERNAME=admin@example.com
DEFAULT_ADMIN_PASSWORD=choose_a_strong_password
GROQ_API_KEY=your_groq_api_key_here       # optional — only for AI chatbot
```

> On first startup the server seeds a default admin account and website entry using `DEFAULT_ADMIN_USERNAME` / `DEFAULT_ADMIN_PASSWORD` from `.env`. Seeding is skipped if these aren't set.

### Frontend

```bash
cd frontend
npm install
npm start              # serves on http://localhost:4200
```

**API URL config** — `src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:3000',
  uploadUrl: 'http://127.0.0.1:3000/getimage'
};
```

### Enable the AI Chatbot

1. Get a free API key at [console.groq.com](https://console.groq.com/)
2. Add `GROQ_API_KEY=your_key` to `backend/.env`
3. Generate product embeddings (run once, re-run after adding products):
   ```bash
   cd backend
   node scripts/generate-embeddings.js
   ```
4. Uncomment the chat route in `backend/server.js`

---

## Default Admin Account

No default credentials ship with this repo. On first run, the server seeds one admin account using `DEFAULT_ADMIN_USERNAME` and `DEFAULT_ADMIN_PASSWORD` from your `.env` file — set these to your own values before starting the backend.

---

## API Reference

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/login` | Admin login → JWT token | — |
| `POST` | `/auth/register` | Create admin account | ✓ |
| `GET` | `/product/active/full/all` | All active products (cached) | — |
| `GET` | `/product/all/:category` | Products by category | — |
| `GET` | `/product/active/search` | Full-text product search | — |
| `GET` | `/product/getbyid/:id` | Single product detail | — |
| `POST` | `/product/create` | Create product + images | ✓ |
| `PUT` | `/product/update/:id` | Update product | ✓ |
| `DELETE` | `/product/delete/:id` | Delete product | ✓ |
| `POST` | `/product/track/view/:id` | Track product view (async geo) | — |
| `POST` | `/product/track/buy/:id` | Track buy click | — |
| `POST` | `/product/track/cart/:id` | Track add-to-cart | — |
| `GET` | `/category/active/all` | Active categories (cached) | — |
| `GET` | `/website/general` | Website metadata | — |
| `POST` | `/api/chat/message` | AI chatbot message | — |

---

## Performance Benchmarks

| Metric | Before Optimization | After Optimization |
|---|---|---|
| Query speed | Full collection scans | Instant (9+ indexes) |
| DB load for categories | Every request hits DB | 80–90% served from cache |
| Response payload size | Uncompressed | 60–80% smaller (gzip) |
| Geolocation tracking | Blocks API response (~300ms) | Async (~10ms API response) |
| Uploaded image size | Original | Auto-compressed (Sharp) |

---

## Screenshots

> *Coming soon — UI screenshots and demo GIF*

---

## Roadmap

- [ ] Re-enable and fully document the AI chatbot endpoint
- [ ] Payment gateway integration (CMI / Stripe)
- [ ] Customer accounts and order history
- [ ] Product reviews and ratings
- [ ] Email notifications (order confirmation)
- [ ] PWA / mobile app

---

## Author

**Ilyas Delfazazen**
- GitHub: [@ilyasdelfazazen](https://github.com/ilyasdelfazazen)
- Email: ilyasdelfazazen@gmail.com

---

## License

This project is licensed under the MIT License.
