# E-Book Maker API Server

A Node.js/Express backend API for the E-Book Maker application with MongoDB integration.

## Features

- **Authentication**: JWT-based authentication with bcrypt password hashing
- **Projects**: Create, manage, and collaborate on e-book projects
- **Chapters**: Rich text editing with comments and revision history
- **Media**: File upload and management for images, videos, and documents
- **Collaboration**: Real-time collaboration with role-based permissions
- **Export**: Generate PDF and EPUB formats from projects
- **Security**: Rate limiting, CORS, and input validation

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment file:
   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/ebook-maker
   JWT_SECRET=your-super-secret-jwt-key-change-in-production
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:5173
   UPLOAD_MAX_SIZE=10485760
   ```

5. Ensure MongoDB is running on your system

6. Start the development server:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify` - Verify JWT token

### Projects
- `GET /api/projects` - Get all projects for user
- `GET /api/projects/:id` - Get project by ID
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `GET /api/projects/:id/stats` - Get project statistics
- `POST /api/projects/:id/collaborators` - Add collaborator
- `PUT /api/projects/:id/collaborators/:userId` - Update collaborator
- `DELETE /api/projects/:id/collaborators/:userId` - Remove collaborator

### Chapters
- `GET /api/chapters/project/:projectId` - Get chapters for project
- `GET /api/chapters/:id` - Get chapter by ID
- `POST /api/chapters` - Create new chapter
- `PUT /api/chapters/:id` - Update chapter
- `DELETE /api/chapters/:id` - Delete chapter
- `PUT /api/chapters/project/:projectId/reorder` - Reorder chapters
- `POST /api/chapters/:id/comments` - Add comment
- `PUT /api/chapters/:id/comments/:commentId/resolve` - Resolve comment

### Media
- `GET /api/media/project/:projectId` - Get media for project
- `GET /api/media/:id` - Get media by ID
- `POST /api/media/upload/:projectId` - Upload media file
- `PUT /api/media/:id` - Update media metadata
- `DELETE /api/media/:id` - Delete media file
- `POST /api/media/:id/usage/:chapterId` - Add media usage
- `GET /api/media/project/:projectId/stats` - Get media statistics

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (admin only)
- `GET /api/users/search/collaboration` - Search users for collaboration
- `GET /api/users/:id/dashboard` - Get user dashboard stats

### Exports
- `GET /api/exports/project/:projectId` - Get export history
- `POST /api/exports/project/:projectId` - Create new export
- `GET /api/exports/:id/status` - Get export status
- `GET /api/exports/:id/download` - Download export
- `DELETE /api/exports/:id` - Delete export
- `GET /api/exports/formats` - Get available formats

## Database Schema

The API uses MongoDB with the following collections:
- `users` - User accounts and profiles
- `projects` - E-book projects with metadata
- `chapters` - Project chapters with content
- `media` - Uploaded files and media
- `exports` - Export history and files

## Error Handling

The API uses consistent error responses:
```json
{
  "error": "Error Type",
  "message": "Human-readable error message"
}
```

## Security

- JWT authentication with configurable expiration
- Password hashing with bcrypt
- Rate limiting (1000 requests per 15 minutes)
- CORS configuration
- Input validation and sanitization
- File upload size limits

## Development

### Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests

### File Structure

```
server/
├── src/
│   ├── models/          # Mongoose models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   └── server.js        # Main server file
├── uploads/             # File uploads directory
├── .env                 # Environment variables
├── package.json         # Dependencies and scripts
└── README.md           # This file
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License 