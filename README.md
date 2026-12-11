# City Gate Apartments - Hotel Management System

A full-stack Next.js 14+ application for managing a hotel/apartment booking system with admin dashboard, online payments via Paystack, bank transfer reservations, and comprehensive hotel management.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Database Schema](#database-schema)
- [Environment Variables](#environment-variables)
- [Frontend Pages](#frontend-pages)
- [Backend API Endpoints](#backend-api-endpoints)
- [Authentication Flow](#authentication-flow)
- [Reservation Flow](#reservation-flow)
- [Payment Flow](#payment-flow)
- [Admin Dashboard](#admin-dashboard)
- [Transfer Details Configuration](#transfer-details-configuration)
- [Getting Started](#getting-started)
- [File Structure](#file-structure)

## Architecture Overview

```
Frontend (Next.js App Router)
  ├── Public Pages (/, /rooms, /about, /contact, etc.)
  ├── Admin Pages (/admin/*) - JWT protected
  └── API Routes (/api/*)

Backend (TypeORM + PostgreSQL)
  ├── Entities (11 tables matching actual DB schema)
  ├── Services (business logic layer)
  ├── DTOs (Zod validation schemas)
  └── Providers (Paystack, Cloudinary, Brevo Email)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14+ (App Router) |
| Database | PostgreSQL via TypeORM |
| Auth | JWT (HTTP-only cookie) |
| Payment | Paystack |
| Storage | Cloudinary (images) |
| Email | Brevo (Sendinblue) API |
| UI | Tailwind CSS + shadcn/ui |
| Toast | Sonner |
| Icons | Lucide React |

## Database Schema

All tables use **UUID** primary keys. The schema matches the actual PostgreSQL database:

### rooms
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Room identifier |
| name | text | Room name |
| description | text | Room description |
| price | numeric | Price per night |
| capacity | integer | Max guests |
| amenities | text[] | List of amenities |
| images | text[] | Image URLs |
| available | boolean | Availability flag |

### reservations
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Reservation ID |
| room_id | UUID (FK) | Linked room |
| guest_name | text | Guest full name |
| guest_email | text | Guest email |
| guest_phone | text | Guest phone |
| check_in_date | date | Check-in date |
| check_out_date | date | Check-out date |
| number_of_guests | integer | Total guests |
| total_price | numeric | Total amount |
| status | text | pending/confirmed/checked_in/checked_out/cancelled |
| payment_status | text | pending/paid/refunded |

### transactions
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Transaction ID |
| reservation_id | UUID (FK) | Linked reservation |
| amount | numeric | Payment amount |
| payment_method | text | paystack/transfer |
| transaction_reference | text | Paystack reference |
| status | text | pending/paid/refunded |

### Other Tables
- **admins** - Admin users (email, password_hash, name, role, active)
- **amenities** - Room amenities (name, icon, description)
- **features** - Room features (title, icon, description)
- **complaints** - Guest complaints/feedback (guest_name, guest_email, subject, message, room_number, status)
- **drinks** - Bar/drink menu (name, description, price, category, image_url)
- **facilities** - Hotel facilities (name, description, images)
- **menu** - Restaurant menu items (name, description, price, category, image_url)
- **services** - Additional services (name, description)

## Environment Variables

Create a `.env` file in the project root:

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://neondb_owner:npg_WyGZ3BCjmfU7@ep-still-queen-ah0g71sg-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

# Auth
JWT_SECRET="hotelmanagement@23412!>23?/=#~¬"

# Cloudinary (Image Uploads)
CLOUDINARY_CLOUD_NAME=dl71ghsnb
CLOUDINARY_API_KEY=643661996527288
CLOUDINARY_API_SECRET=OW62ChzhjRKRS3bUXE2XQgFimjU

# Brevo Email (Sendinblue)
BREVO_API_KEY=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
BREVO_SENDER_EMAIL=xawft@xawft.space
BREVO_SENDER_NAME=EbeanoMarket

# Paystack (Payments)
PAYSTACK_SECRET_KEY=sk_test_87f94f74f51f9684f94e6f4e22e08b572d5b381e
FRONTEND_URL=http://localhost:3000

# Contact
CONTACT_EMAIL=discoverysuiteshandles@gmail.com
```

## Frontend Pages

### Public Pages (No Auth Required)

| Page | Route | What It Displays | Backend Connection |
|------|-------|-----------------|-------------------|
| **Home** | `/` | Hero carousel, room preview, facilities, reservation form with payment method selector | `GET /api/rooms` (room list), `POST /api/reservation` (submit booking) |
| **Rooms** | `/rooms` | All rooms with pricing, capacity, amenities | `GET /api/rooms` |
| **Room Detail** | `/rooms/[id]` | Single room with image gallery, details, booking CTA | `GET /api/rooms/[id]` |
| **About** | `/about` | Hotel story, team, values | Static content |
| **Experience** | `/experience` | Guest experiences, testimonials | Static content |
| **Gallery** | `/gallery` | Photo gallery | Static content |
| **Menu** | `/menu` | Restaurant menu items | `GET /api/menu` |
| **Drinks** | `/drinks` | Bar/drink menu | `GET /api/drinks` |
| **Facilities** | `/facilities` | Hotel facilities overview | `GET /api/facilities` |
| **Contact** | `/contact` | Contact form (creates complaint) | `POST /api/complaints` |
| **Reservation Detail** | `/reservation/[id]` | View reservation details, cancel booking | `GET /api/reservation/[id]`, `PATCH /api/reservation/cancel/[id]` |

### Admin Pages (JWT Protected)

| Page | Route | What It Displays | Backend Connection |
|------|-------|-----------------|-------------------|
| **Admin Home** | `/admin` | Landing page with feature cards | Static |
| **Login** | `/admin/login` | Admin authentication form | `POST /api/auth/admin/login` |
| **Dashboard** | `/admin/dashboard` | Stats, today's check-ins, revenue, facilities overview | `GET /api/rooms`, `GET /api/facilities`, `GET /api/service`, `GET /api/reservation` |
| **Rooms** | `/admin/rooms` | Room cards with images, availability status | `GET /api/rooms` |
| **Room Detail** | `/admin/rooms/[id]` | Edit room name, description, price, capacity, availability | `GET /api/rooms/[id]`, `PUT /api/rooms/[id]`, `DELETE /api/rooms/[id]` |
| **Create Room** | `/admin/rooms/create` | Form to create new room | `POST /api/rooms` |
| **Reservations** | `/admin/reservations` | All reservations with status filter | `GET /api/reservation` |
| **Reservation Detail** | `/admin/reservations/[id]` | Guest info, booking details, check-in/check-out actions | `GET /api/reservation/[id]`, `PATCH /api/reservation/[id]` |
| **Manual Booking** | `/admin/reservations/manual` | Form to create reservation manually | `POST /api/reservation/manual` |
| **Drinks** | `/admin/drinks` | Drink menu CRUD | `GET/POST/DELETE /api/drinks` |
| **Menu** | `/admin/menu` | Restaurant menu CRUD | `GET/POST/DELETE /api/menu` |
| **Facilities** | `/admin/facilities` | Facilities CRUD with images | `GET/POST/DELETE /api/facilities` |
| **Amenities & Features** | `/admin/amenities-features` | Amenities and features CRUD | `GET/POST/DELETE /api/amenities`, `GET/POST/DELETE /api/features` |
| **Complaints** | `/admin/complaints` | List of guest complaints/feedback | `GET /api/complaints` |
| **Complaint Detail** | `/admin/complaints/[id]` | View complaint, send response | `GET /api/complaints/[id]`, `POST /api/complaints/response/[id]` |
| **Admins** | `/admin/admins` | Admin users CRUD | `GET/POST/DELETE /api/admins` |
| **Services** | `/admin/services` | Hotel services CRUD | `GET/POST/DELETE /api/service` |
| **Transactions** | `/admin/transactions` | Payment transactions table | `GET /api/transaction` |

## Backend API Endpoints

### Public Endpoints (No Auth)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| GET | `/api/rooms` | List all rooms | - |
| GET | `/api/rooms/[id]` | Get single room | - |
| GET | `/api/facilities` | List all facilities | - |
| GET | `/api/drinks` | List all drinks | - |
| GET | `/api/menu` | List all menu items | - |
| POST | `/api/complaints` | Submit contact/complaint | `{ guestName, guestEmail, subject, message, roomNumber? }` |
| POST | `/api/reservation` | Create new reservation | `{ roomId, guestName, guestEmail, guestPhone?, checkInDate, checkOutDate, numberOfGuests }` |
| GET | `/api/reservation/[id]` | Get reservation details | - |
| PATCH | `/api/reservation/cancel/[id]` | Cancel reservation | - |
| POST | `/api/paystack/webhook` | Paystack webhook handler | Raw webhook body |
| GET | `/api/cron` | Auto-update reservation statuses | - |

### Admin Endpoints (JWT Cookie Required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/admin/login` | Admin login (returns JWT cookie) |
| GET | `/api/auth/admin/login` | Verify auth token |
| GET | `/api/admins` | List all admins |
| POST | `/api/admins` | Create new admin |
| GET | `/api/admins/[id]` | Get admin by ID |
| PUT | `/api/admins/[id]` | Update admin |
| DELETE | `/api/admins/[id]` | Delete admin |
| GET | `/api/amenities` | List amenities |
| POST | `/api/amenities` | Create amenity |
| GET | `/api/amenities/[id]` | Get amenity |
| PUT | `/api/amenities/[id]` | Update amenity |
| DELETE | `/api/amenities/[id]` | Delete amenity |
| GET | `/api/features` | List features |
| POST | `/api/features` | Create feature |
| GET | `/api/features/[id]` | Get feature |
| PUT | `/api/features/[id]` | Update feature |
| DELETE | `/api/features/[id]` | Delete feature |
| POST | `/api/rooms` | Create room |
| PUT | `/api/rooms/[id]` | Update room |
| DELETE | `/api/rooms/[id]` | Delete room |
| POST | `/api/rooms/images/[id]` | Upload room images |
| POST | `/api/rooms/image/[id]` | Update single room image |
| GET | `/api/drinks` | List drinks |
| POST | `/api/drinks` | Create drink |
| GET | `/api/drinks/[id]` | Get drink |
| PUT | `/api/drinks/[id]` | Update drink |
| DELETE | `/api/drinks/[id]` | Delete drink |
| POST | `/api/drinks/[id]/image` | Upload drink image |
| GET | `/api/facilities` | List facilities |
| POST | `/api/facilities` | Create facility |
| GET | `/api/facilities/[id]` | Get facility |
| PUT | `/api/facilities/[id]` | Update facility |
| DELETE | `/api/facilities/[id]` | Delete facility |
| POST | `/api/facilities/[id]/image` | Upload facility images |
| POST | `/api/facilities/[id]/dp` | Upload facility display picture |
| GET | `/api/menu` | List menu items |
| POST | `/api/menu` | Create menu item |
| GET | `/api/menu/[id]` | Get menu item |
| PUT | `/api/menu/[id]` | Update menu item |
| DELETE | `/api/menu/[id]` | Delete menu item |
| POST | `/api/menu/[id]/image` | Upload menu item image |
| GET | `/api/service` | List services |
| POST | `/api/service` | Create service |
| GET | `/api/service/[id]` | Get service |
| PUT | `/api/service/[id]` | Update service |
| DELETE | `/api/service/[id]` | Delete service |
| GET | `/api/complaints` | List complaints |
| GET | `/api/complaints/[id]` | Get complaint |
| DELETE | `/api/complaints/[id]` | Delete complaint |
| POST | `/api/complaints/response/[id]` | Respond to complaint |
| GET | `/api/reservation` | List all reservations |
| PATCH | `/api/reservation/[id]` | Update reservation status |
| POST | `/api/reservation/manual` | Create manual reservation |
| PATCH | `/api/reservation/cancel-manually/[id]` | Cancel reservation (admin) |
| GET | `/api/reservation/room/[id]` | Get room reservations |
| GET | `/api/transaction` | List transactions |
| GET | `/api/transaction/[id]` | Get transaction |
| DELETE | `/api/transaction/[id]` | Delete transaction |
| GET | `/api/transaction/reference/[reference]` | Find by reference |
| POST | `/api/transaction/update/[reference]` | Update by reference |
| POST | `/api/transaction/refund/[id]` | Refund transaction |

## Authentication Flow

```
1. Admin visits /admin/login
2. Enters email + password
3. POST /api/auth/admin/login
4. Server validates against admins table (bcrypt)
5. JWT token generated with { name, sub: adminId }
6. Token stored in HTTP-only cookie (maxAge: 86400s)
7. All admin API routes check cookie via verifyAuth()
8. AdminAuthContext stores admin state in React
9. AdminGuard redirects unauthenticated users to /admin/login
```

## Reservation Flow

### Online Payment (Paystack)

```
User fills form on / (home page)
  -> Selects "Pay Online"
  -> POST /api/reservation
    -> Validates with Zod
    -> Calculates nights * price = totalPrice
    -> Creates Paystack transaction
    -> Creates reservation (status: pending, paymentStatus: pending)
    -> Returns { reservation, authUrl }
  -> User redirected to Paystack payment page
  -> After payment, Paystack redirects to /reservation/success
  -> Paystack webhook POST /api/paystack/webhook
    -> Verifies HMAC signature
    -> Updates transaction status to "paid"
    -> Updates reservation paymentStatus to "paid"
```

### Bank Transfer

```
User fills form on / (home page)
  -> Selects "Bank Transfer"
  -> TransferConfirmationModal opens
  -> Displays bank details from lib/transfer-details.ts
  -> User copies account details
  -> User fills their bank details
  -> Clicks "Confirm Transfer Made"
  -> Admin verifies payment manually in dashboard
```

## Payment Flow

```
Reservation Form
  -> POST /api/reservation
    -> createReservation() service
      -> Finds room by ID
      -> Calculates total price
      -> createTransaction() -> Paystack initialize
      -> Saves reservation to DB
      -> Updates transaction with reservationId
  -> Webhook /api/paystack/webhook
    -> handleChargeSuccess() -> marks transaction "paid"
    -> handleRefundProcessed() -> marks transaction "refunded"
```

## Admin Dashboard

The admin dashboard provides full CRUD for:

- **Rooms**: Create, edit (name, description, price, capacity, availability), delete, upload images
- **Reservations**: View all, filter by status, update status (check-in, check-out, cancel), create manual bookings
- **Menu/Drinks**: Manage restaurant and bar offerings with images
- **Facilities**: Manage hotel facilities with image uploads
- **Amenities/Features**: Manage room attributes (WiFi, AC, etc.)
- **Complaints**: View guest feedback, send email responses
- **Admins**: Manage admin users (superadmin only)
- **Services**: Manage additional hotel services
- **Transactions**: View all payment transactions with status

## Transfer Details Configuration

Bank transfer details are configured in `lib/transfer-details.ts`:

```typescript
export interface TransferDetails {
  accountName: string;
  accountNumber: string;
  bankName: string;
  currency: string;
  instructions: string[];
}

export const transferDetails: TransferDetails = {
  accountName: "CITY GATE APARTMENTS",
  accountNumber: "8605622019",
  bankName: "FCMB",
  currency: "NGN",
  instructions: [
    "Transfer the exact amount shown on your reservation",
    "Use your reservation ID as the transfer narration/description",
    "After making the transfer, click 'Confirm Transfer Made' below",
    "Your reservation will be confirmed within 24 hours of payment verification",
  ],
};
```

**To change bank details:** Simply edit `lib/transfer-details.ts`. No other files need to be changed. The `TransferConfirmationModal` component imports and uses this config directly.

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables in `.env`
4. Start development server: `npm run dev`
5. Open `http://localhost:3000`

### Admin Access

1. Create an admin directly in the database or via API
2. Navigate to `/admin/login`
3. Login with admin credentials
4. Access full admin dashboard

## File Structure

```
app/
  page.tsx                    # Home page with hero, rooms, facilities, reservation form
  layout.tsx                  # Root layout with Toaster
  globals.css                 # Global styles + Tailwind
  about/page.tsx              # About page
  contact/page.tsx            # Contact page
  drinks/page.tsx             # Public drinks menu
  experience/page.tsx         # Experience page
  facilities/page.tsx         # Public facilities
  gallery/page.tsx            # Photo gallery
  menu/page.tsx               # Public restaurant menu
  rooms/page.tsx              # Room listings
  rooms/[id]/page.tsx         # Room detail
  reservation/[id]/page.tsx   # Reservation detail + cancel
  admin/
    page.tsx                  # Admin landing
    layout.tsx                # Admin layout with auth guard
    login/page.tsx            # Admin login
    dashboard/page.tsx        # Dashboard with stats
    rooms/page.tsx            # Room management
    rooms/[id]/page.tsx       # Room detail/edit
    rooms/create/page.tsx     # Create room form
    reservations/page.tsx     # Reservation list
    reservations/[id]/page.tsx # Reservation detail
    reservations/manual/page.tsx # Manual booking
    drinks/page.tsx           # Drink management
    menu/page.tsx             # Menu management
    facilities/page.tsx       # Facility management
    amenities-features/page.tsx # Amenities & features
    complaints/page.tsx       # Complaints list
    complaints/[id]/page.tsx  # Complaint detail
    admins/page.tsx           # Admin management
    services/page.tsx         # Service management
    transactions/page.tsx     # Transaction list
  api/
    rooms/route.ts            # Room CRUD
    rooms/[id]/route.ts
    rooms/images/[id]/route.ts
    rooms/image/[id]/route.ts
    reservation/route.ts      # Reservation CRUD
    reservation/[id]/route.ts
    reservation/manual/route.ts
    reservation/cancel/[id]/route.ts
    reservation/cancel-manually/[id]/route.ts
    reservation/room/[id]/route.ts
    transaction/route.ts      # Transaction CRUD
    transaction/[id]/route.ts
    transaction/reference/[reference]/route.ts
    transaction/update/[reference]/route.ts
    transaction/refund/[id]/route.ts
    complaints/route.ts       # Complaint CRUD
    complaints/[id]/route.ts
    complaints/response/[id]/route.ts
    drinks/route.ts           # Drink CRUD
    drinks/[id]/route.ts
    drinks/[id]/image/route.ts
    menu/route.ts             # Menu CRUD
    menu/[id]/route.ts
    menu/[id]/image/route.ts
    facilities/route.ts       # Facility CRUD
    facilities/[id]/route.ts
    facilities/[id]/image/route.ts
    facilities/[id]/dp/route.ts
    facilities/[id]/open-or-close/route.ts
    amenities/route.ts        # Amenity CRUD
    amenities/[id]/route.ts
    features/route.ts         # Feature CRUD
    features/[id]/route.ts
    service/route.ts          # Service CRUD
    service/[id]/route.ts
    admins/route.ts           # Admin CRUD
    admins/[id]/route.ts
    auth/admin/login/route.ts # Auth endpoints
    paystack/webhook/route.ts # Paystack webhook
    cron/route.ts             # Cron job for auto status updates
lib/
  db/
    index.ts                  # TypeORM DataSource connection
    entities/
      Admin.ts, Amenity.ts, Complaint.ts, Drink.ts,
      Facility.ts, Feature.ts, Menu.ts, Reservation.ts,
      Room.ts, Service.ts, Transaction.ts
    enums/ReservationStatus.ts
    types/paystack.types.ts
  dtos/index.ts               # Zod validation schemas
  services/
    admin.service.ts          # Admin business logic
    amenity.service.ts
    complaint.service.ts
    drink.service.ts
    facility.service.ts
    feature.service.ts
    menu.service.ts
    reservation.service.ts
    room.service.ts
    service.service.ts
    transaction.service.ts
  providers/
    cloudinary.ts             # Cloudinary image upload
    mailer.ts                 # Brevo email sending
    paystack.ts               # Paystack API
  middleware/
    auth.ts                   # JWT verify/generate
  transfer-details.ts         # Bank transfer config
components/
  ui/                         # shadcn/ui components
  TransferConfirmationModal.tsx # Bank transfer modal
  FacilityImageCarousel.tsx   # Facility image carousel
  Header.tsx                  # Site header
  Footer.tsx                  # Site footer
  admin/AdminLayout.tsx       # Admin sidebar layout
contexts/
  AdminAuthContext.tsx        # Admin auth React context
```

## Key Features

- **Responsive Design**: Mobile-first with Tailwind CSS
- **Image Uploads**: Cloudinary integration for rooms, facilities, drinks, menu
- **Payment Integration**: Paystack for online payments with webhook handling
- **Bank Transfer**: Configurable transfer details via `lib/transfer-details.ts`
- **Admin Dashboard**: Full CRUD with JWT authentication
- **Toast Notifications**: Sonner for user feedback
- **Reservation Management**: Check-in/check-out/cancel workflow
- **Complaint System**: Guest feedback with admin email response
- **Cron Job**: Auto-updates reservation statuses daily
