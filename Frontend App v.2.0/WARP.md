# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

The Agro-Bridge Agricultural App is a React-based frontend application built for managing agricultural operations, markets, and various stakeholders. The original design is available at https://www.figma.com/design/jMtfYb9rsiNfKtwiiJbZ2o/Agro-Bridge-Agricultural-App.

## Development Commands

### Setup
```bash
npm i
```

### Development Server
```bash
npm run dev
```
Starts the development server on port 3000 with auto-open browser functionality.

### Build
```bash
npm run build
```
Creates production build in the `build` directory.

## Architecture Overview

### Tech Stack
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with SWC plugin for fast compilation
- **Styling**: Tailwind CSS v4 with shadcn/ui components
- **Routing**: React Router v7 with nested routes
- **Authentication**: Firebase Auth with custom token authentication
- **State Management**: React Context for authentication and user profiles
- **UI Components**: Extensive use of Radix UI primitives with custom styling
- **Charts**: Recharts for data visualization
- **Icons**: Lucide React and Tabler Icons

### Authentication Flow
The app uses Firebase Authentication with a dual-layer approach:
1. Firebase custom token authentication via backend API
2. User profile fetching from Express backend at `http://localhost:5000`
3. Role-based access control with account types stored in Firestore

## Key Directory Structure

```
src/
├── components/
│   ├── UI_codes/           # Reusable UI components (charts, navigation, forms)
│   ├── ui/                 # shadcn/ui components (50+ components)
│   ├── admin/              # Admin-specific components and pages
│   │   ├── auth/           # Admin authentication
│   │   └── dashboard/      # Admin dashboard pages and forms
│   ├── dashboard/          # User dashboard components
│   │   ├── forms/          # User forms (loan application, add product)
│   │   └── pages/          # Dashboard pages (overview, market, wallet, etc.)
│   ├── auth/               # Authentication forms
│   ├── navigation/         # Navigation components
│   └── figma/              # Figma-related components
├── context/                # React contexts for state management
│   ├── AuthContext.tsx     # Firebase authentication and user profile
│   └── userAccountType.ts  # Firestore account type utilities
├── app/                    # App-specific data and configurations
└── assets/                 # Static assets (images)
```

## Multi-Role System

The application supports multiple user roles with role-based navigation and access control:

### User Roles
- **farmer**: Can access products, loans, market, wallet, orders
- **customer**: Market access, wallet, orders
- **business_entity**: Similar to customer with business features
- **supplier**: Supply chain management features
- **labor_worker**: Labour request management
- **delivery_person**: Delivery request management

### Admin System
Separate admin interface with hierarchical permissions:
- Admin landing page (`/admin`)
- Admin authentication (`/adminsignin`) 
- Admin dashboard (`/admindashboard`) with comprehensive management tools
- Admin console with role-based access levels

## Environment Configuration

### Required Environment Variables
```bash
# Firebase Configuration
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Backend API Endpoints (defaults to localhost:5000)
VITE_SIGNUP_API_URL=
VITE_SIGNIN_API_URL=
VITE_CREATE_LOAN_API_URL=
VITE_ADD_PRODUCT_API_URL=
VITE_IMAGE_UPLOAD_API_URL=
VITE_GET_MYPRODUCTS_API_URL=
VITE_DELETE_PRODUCT_API_URL=
VITE_GET_PRODUCT_IMAGE_API_URL=
VITE_UPDATE_PRODUCT_API_URL=
VITE_GET_WALLET_API_URL=
VITE_GET_VERIFY_WALLET_API_URL=
```

## Important Technical Notes

### Path Aliases
- `@/*` maps to `src/*` for clean imports
- Extensive Vite aliases for versioned packages (see `vite.config.ts`)

### Component Architecture
- Heavy use of compound components pattern (especially in admin sections)
- Role-based conditional rendering throughout the application
- Shared UI components in `components/UI_codes/` for cross-feature usage

### Authentication Context
- `AuthContext` manages Firebase user, JWT token, and user profile
- Automatic profile fetching on authentication state changes
- Protected routes redirect unauthenticated users to signin

### Routing Structure
- Nested routes for dashboard pages with outlet rendering
- Separate admin routing with protected admin routes
- Role-based navigation filtering in dashboard sidebar

### Backend Integration
- All API calls expect Bearer token authentication
- Backend runs on localhost:5000 by default
- RESTful endpoints for user management, products, loans, and wallet operations

### State Management Pattern
- React Context for global state (auth, user profile)
- Local component state for UI interactions
- No external state management library (Redux, Zustand, etc.)