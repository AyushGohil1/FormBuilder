# Form Builder Application (Survey & Quiz System)

A full-stack form builder application built with Next.js, NextAuth, Prisma, PostgreSQL, and Tailwind CSS. Create forms, surveys, and quizzes, share them publicly, and collect responses.

## Features

- ✅ **Google OAuth Authentication** - Sign in with Google
- ✅ **Form Builder** - Create forms with multiple question types
- ✅ **Question Types** - Short text, long text, multiple choice, checkbox, dropdown
- ✅ **Quiz Mode** - Enable quiz mode with points and correct answers
- ✅ **Public Forms** - Share forms via unique share links
- ✅ **Response Management** - View and analyze responses
- ✅ **CSV Export** - Export responses as CSV
- ✅ **Single Submission** - Option to allow only one submission per user
- ✅ **Form Settings** - Publish/unpublish, close forms, configure submission rules

## Tech Stack

- **Next.js 16** (App Router) - React framework
- **TypeScript** - Type safety
- **NextAuth** - Authentication with Google OAuth
- **Prisma** - Database ORM
- **PostgreSQL** - Database
- **Tailwind CSS** - Styling

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Google OAuth credentials (Client ID and Secret)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Database (use direct postgresql:// connection, not prisma+postgres://)
DATABASE_URL="postgresql://username:password@localhost:5432/database_name"

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_random_secret_string_min_32_chars
```

**Important:** The `DATABASE_URL` must be a direct PostgreSQL connection string (format: `postgresql://user:password@host:port/database`), not a Prisma connection string.

### 3. Database Setup

Run Prisma migrations to create the database schema:

```bash
npx prisma migrate dev --name init
```

This will:
- Create all necessary tables (NextAuth tables + Form Builder tables)
- Generate Prisma Client

### 4. Generate Prisma Client

If needed, generate the Prisma Client:

```bash
npx prisma generate
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
fba/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/    # NextAuth configuration
│   │   ├── forms/                  # Form API routes
│   │   ├── questions/              # Question API routes
│   │   └── options/                # Option API routes
│   ├── dashboard/                  # Dashboard page
│   ├── forms/[id]/
│   │   ├── edit/                   # Form editor
│   │   └── responses/              # Responses list and detail
│   ├── f/[shareId]/                # Public form view
│   ├── layout.tsx                  # Root layout
│   ├── page.tsx                    # Home page
│   └── providers.tsx              # NextAuth SessionProvider
├── components/
│   ├── Navbar.tsx                  # Navigation bar
│   ├── FormEditorClient.tsx        # Form editor component
│   └── FormSubmissionClient.tsx    # Public form submission
├── lib/
│   ├── prisma.ts                   # Prisma client instance
│   └── auth.ts                     # Auth helper functions
├── prisma/
│   └── schema.prisma               # Database schema
└── types/
    └── next-auth.d.ts              # NextAuth type definitions
```

## Key Routes

- `/` - Home page with sign in
- `/dashboard` - User dashboard (protected)
- `/dashboard/create` - Create new form (protected)
- `/forms/[id]/edit` - Edit form (protected, owner only)
- `/forms/[id]/responses` - View responses (protected, owner only)
- `/forms/[id]/responses/[responseId]` - Response details (protected, owner only)
- `/f/[shareId]` - Public form view
- `/f/[shareId]/success` - Submission success page

## Database Schema

### NextAuth Tables
- `User` - User accounts
- `Account` - OAuth accounts
- `Session` - User sessions
- `VerificationToken` - Email verification tokens

### Form Builder Tables
- `Form` - Forms/surveys/quizzes
- `Question` - Form questions
- `Option` - Question options (for multiple choice, checkbox, dropdown)
- `Response` - Form submissions
- `Answer` - Individual answers to questions
- `AnswerOption` - Many-to-many for checkbox selections

## API Routes

### Forms
- `PATCH /api/forms/[id]` - Update form settings
- `DELETE /api/forms/[id]` - Delete form
- `POST /api/forms/[id]/submit` - Submit form response
- `GET /api/forms/[id]/export.csv` - Export responses as CSV

### Questions
- `POST /api/questions` - Create question
- `PATCH /api/questions/[id]` - Update question
- `DELETE /api/questions/[id]` - Delete question
- `POST /api/questions/[id]/reorder` - Reorder question

### Options
- `POST /api/options` - Create option
- `PATCH /api/options/[id]` - Update option
- `DELETE /api/options/[id]` - Delete option

## Features Checklist

### Authentication
- [x] Google OAuth sign in
- [x] Protected routes
- [x] Session management
- [x] User persistence in database

### Form Builder
- [x] Create/edit forms
- [x] Form settings (title, description, publish, close, quiz mode)
- [x] Add/edit/delete questions
- [x] Multiple question types
- [x] Question reordering
- [x] Options management for choice-based questions
- [x] Quiz mode with points and correct answers

### Form Submission
- [x] Public form view
- [x] Form validation
- [x] Response storage
- [x] Single submission enforcement
- [x] Score calculation for quizzes
- [x] Success page with score

### Response Management
- [x] View all responses
- [x] Response details
- [x] CSV export
- [x] Quiz scoring display

## Development

### Run Migrations

```bash
npx prisma migrate dev
```

### View Database

```bash
npx prisma studio
```

### Build for Production

```bash
npm run build
npm start
```

## Environment Variables Reference

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | Yes |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | Yes |
| `NEXTAUTH_URL` | Base URL of your app | Yes |
| `NEXTAUTH_SECRET` | Secret for NextAuth (min 32 chars) | Yes |

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Verify `DATABASE_URL` format is correct (`postgresql://...` not `prisma+postgres://...`)
- Check database credentials

### Authentication Issues
- Verify Google OAuth credentials are correct
- Check redirect URIs in Google Cloud Console
- Ensure `NEXTAUTH_URL` matches your app URL

### Migration Issues
- Run `npx prisma migrate reset` to reset database (WARNING: deletes all data)
- Ensure database exists before running migrations
- Check Prisma schema for syntax errors

## License

MIT
