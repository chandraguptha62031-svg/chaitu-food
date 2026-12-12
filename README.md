# CHAITU FOODS — Online Ordering & Private Restaurant Admin System

Full-stack, mobile-responsive restaurant ordering application built with **React.js + Tailwind CSS**, **Node.js + Express.js**, **MongoDB (Mongoose)**, **Socket.IO**, and **Razorpay + UPI QR + COD** payment integration.

## Key Features

### Customer Ordering Website (`/`)
- **Menu & Search**: All 15 Chaitu Foods menu items with photographs, descriptions, INR (₹) pricing, category filtering, veg/non-veg indicators, and real-time availability.
- **Shopping Cart & Checkout**: Slide-over cart drawer + dedicated `/cart` page.
- **Dine-in Table Number System**: Select `Table 01`–`Table 10` (or admin-added tables), **Takeaway**, or **Home Delivery** (address required). Disabled tables are blocked from selection.
- **Table QR Support**: Scanning a table QR opens `/menu?table=TABLE%2005` and auto-selects the table for Dine-in.
- **Payments**:
  - **UPI QR**: Displays Chaitu Foods' uploaded payment QR image, exact payable amount, and UTR submission (stays `PAYMENT PENDING` until verified).
  - **Razorpay & Cards**: Creates real Razorpay orders and verifies HMAC-SHA256 signatures on the server.
  - **Cash on Delivery**: Marks orders as `CASH ON DELIVERY – NOT YET PAID` until collected and confirmed by admin.
- **Customer Auth & Tracking**: Registration, login, profile & order history (`/profile`), live real-time order tracking (`/track`), and WhatsApp support (`7989890353`).

### Separate Private Restaurant Admin Website (`/admin/login`, `/admin`)
- **Strict Privacy & RBAC**: Not linked from customer UI; every `/api/admin/*` route and Socket.IO `admin` room requires a valid `role: 'admin'` JWT.
- **Live Order Notifications**: Real-time Socket.IO order feed with audio chime, browser notifications, live counters, search, status updates (`ACCEPT`, `REJECT`, `START PREPARATION`, `ORDER READY`, `COMPLETED`, `CANCEL`), payment verification, and printable receipts.
- **Table Management (`/admin/tables`)**: View `Available` / `Occupied` / `Disabled` cards, inspect active table session bills & customer names, mark tables available when finished, add/edit/disable tables, and generate downloadable QR codes per table.
- **Menu Management (`/admin/menu`)**: Add, edit, delete, upload food images, and toggle availability.
- **Analytics & Reports (`/admin/analytics`)**: Today's sales, verified paid revenue, most ordered foods, table counts, and Daily/Weekly/Monthly reports with CSV export.
- **Payment QR Settings (`/admin/settings`)**: Upload/replace the restaurant's payment QR image and update UPI ID, contact phone, and opening hours.

---

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your MONGO_URI, JWT_SECRET, ADMIN_PASSWORD, and RAZORPAY keys
npm install
npm run dev
```
By default in development (`ALLOW_MEMORY_DB=true`), if no local `mongod` service is running at `MONGO_URI`, the server automatically starts an embedded `mongodb-memory-server` instance for immediate local testing. For persistent production storage, set `MONGO_URI` to MongoDB Atlas or a local MongoDB instance and set `ALLOW_MEMORY_DB=false`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open:
- Customer Website: `http://localhost:5173`
- Private Admin Portal: `http://localhost:5173/admin/login`

Default seeded Admin credentials (change in `backend/.env` before deploying):
- Email / Mobile: `admin@chaitufoods.com` or `7989890353`
- Password: `ChaituAdmin@2026`

---

## Production Deployment Guide (HTTPS)

1. **Database**: Provision a MongoDB Atlas cluster and copy the `mongodb+srv://...` connection string into `MONGO_URI` with `ALLOW_MEMORY_DB=false`.
2. **Environment Variables**:
   - Set a strong random `JWT_SECRET` (32+ bytes).
   - Set `ADMIN_PASSWORD` to a strong private password.
   - Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from your Razorpay Dashboard.
   - Set `CLIENT_URL` to your HTTPS frontend domain (e.g. `https://chaitufoods.com`).
3. **Frontend Build**:
   ```bash
   cd frontend
   npm run build
   ```
   Deploy `frontend/dist` to Vercel / Netlify / Nginx (configured with SPA fallback `try_files $uri /index.html;`) or serve behind Nginx with HTTPS via Let's Encrypt / Certbot.
4. **Backend Hosting**:
   Deploy `backend/` to Render, Railway, or an Ubuntu VPS with PM2 + Nginx reverse proxy (`proxy_pass http://127.0.0.1:5000;` with WebSocket upgrade headers for `/socket.io` and TLS termination via HTTPS).
