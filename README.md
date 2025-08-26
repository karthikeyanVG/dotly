# Full-Stack Authentication Starter 🔐

A production-ready authentication system built with React, TypeScript, Node.js, and MongoDB. Features JWT authentication with refresh tokens, Google OAuth, password reset, and comprehensive security best practices.

## ✨ Features

- **Authentication Methods**
  - Email/Password signup and login
  - Google OAuth 2.0 (both redirect and popup flows)
  - JWT with access & refresh token rotation
  - Secure httpOnly cookies for refresh tokens

- **Security**
  - Password hashing with bcrypt (12+ salt rounds)
  - Rate limiting on auth endpoints
  - CSRF protection
  - Helmet security headers
  - Input validation with Zod
  - Email verification
  - Secure password reset flow

- **User Management**
  - Profile management
  - Password change
  - Account deletion
  - Role-based access control

- **Developer Experience**
  - TypeScript throughout
  - Hot reload in development
  - Comprehensive test suite
  - Docker support
  - ESLint + Prettier
  - Detailed logging with Pino

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- MongoDB 7.0+ (or use Docker)
- Google OAuth credentials (optional)

### Local Development

1. **Clone and install dependencies:**
```bash
git clone <repo-url>
cd dotly
npm run install:all
```

2. **Set up environment variables:**

Server (.env in /server):
```bash
cp server/.env.example server/.env
# Edit server/.env with your values
```

Client (.env in /client):
```bash
cp client/.env.example client/.env
# Edit client/.env with your values
```

3. **Start development servers:**
```bash
# Start both frontend and backend
npm run dev

# Or separately:
cd server && npm run dev  # Backend on http://localhost:4000
cd client && npm run dev  # Frontend on http://localhost:5173
```

### Docker Setup (Recommended)

```bash
# Start all services (app, MongoDB, Mailhog)
docker-compose up

# Access:
# - Frontend: http://localhost:5173
# - Backend: http://localhost:4000
# - Mailhog: http://localhost:8025
```

## 🔧 Configuration

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:4000/api/v1/auth/google/callback` (development)
   - `https://yourdomain.com/api/v1/auth/google/callback` (production)
6. Copy Client ID and Client Secret to `.env`

### Email Configuration

Development uses Mailhog (included in Docker setup). For production:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 📁 Project Structure

```
dotly/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── features/      # Feature modules (auth, etc.)
│   │   ├── hooks/         # Custom React hooks
│   │   ├── services/      # API services
│   │   ├── store/         # Redux store
│   │   └── utils/         # Utilities
│   └── ...
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/        # Configuration files
│   │   ├── middleware/    # Express middleware
│   │   ├── models/        # Mongoose models
│   │   ├── routes/        # API routes
│   │   ├── utils/         # Utilities
│   │   └── __tests__/     # Test files
│   └── ...
└── docker-compose.yml
```

## 🔑 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/auth/signup` | Create new account | No |
| POST | `/api/v1/auth/login` | Login with email/password | No |
| POST | `/api/v1/auth/refresh` | Refresh access token | No (Cookie) |
| POST | `/api/v1/auth/logout` | Logout and revoke tokens | Yes |
| GET | `/api/v1/auth/google` | Initiate Google OAuth | No |
| GET | `/api/v1/auth/google/callback` | Google OAuth callback | No |
| POST | `/api/v1/auth/google/token` | Login with Google ID token | No |
| POST | `/api/v1/auth/forgot-password` | Request password reset | No |
| POST | `/api/v1/auth/reset-password` | Reset password with token | No |
| POST | `/api/v1/auth/verify-email` | Verify email address | No |

### User Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/v1/users/me` | Get current user | Yes |
| PATCH | `/api/v1/users/me` | Update profile | Yes |
| POST | `/api/v1/users/me/change-password` | Change password | Yes |
| DELETE | `/api/v1/users/me` | Delete account | Yes |

## 🧪 Testing

```bash
# Run all tests
npm test

# Backend tests only
cd server && npm test

# Frontend tests only
cd client && npm test

# With coverage
npm run test:coverage
```

## 📝 Example API Usage

### Signup
```bash
curl -X POST http://localhost:4000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'
```

### Login
```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'
```

### Use Access Token
```bash
curl http://localhost:4000/api/v1/users/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## 🛡️ Security Best Practices

- **Password Security**: Bcrypt with 12+ rounds, complexity requirements
- **Token Security**: Short-lived access tokens (15m), refresh token rotation
- **Cookie Security**: httpOnly, Secure, SameSite=Strict
- **Rate Limiting**: Configurable per-route limits
- **Input Validation**: Zod schemas for all inputs
- **Error Handling**: Consistent error responses without information leakage
- **Logging**: Structured logging with Pino, no sensitive data

## 📦 Deployment

### Environment Variables

Ensure all production environment variables are set:

- Strong, unique JWT secrets
- Production MongoDB URL
- SMTP credentials
- Client origin URL
- Google OAuth credentials

### Build for Production

```bash
# Build both frontend and backend
npm run build

# Start production server
cd server && npm start
```

### Security Checklist

- [ ] Change default JWT secrets
- [ ] Enable HTTPS in production
- [ ] Set secure cookie flags
- [ ] Configure CORS for your domain
- [ ] Set up rate limiting
- [ ] Enable email verification
- [ ] Configure CSP headers
- [ ] Set up monitoring/logging
- [ ] Regular security updates

## 📄 License

MIT License