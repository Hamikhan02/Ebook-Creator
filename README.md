# E-Book Maker - Static Version

A collaborative e-book creation platform built with React, TypeScript, and Zustand. This version runs completely offline with static data.

## Features

- ✅ **Project Management**: Create, edit, and delete e-book projects
- ✅ **Chapter System**: Add, edit, and reorder chapters with rich text editing
- ✅ **Static Authentication**: Login/register with static user data
- ✅ **Collaboration Panel**: View project collaborators and activities
- ✅ **Export Functionality**: Export projects to HTML format
- ✅ **Media Library**: Basic media management interface
- ✅ **Responsive Design**: Works on desktop and mobile devices

## Static Data Mode

This version has been converted to work entirely with static data, meaning:

- **No Backend Required**: The app runs completely in the browser
- **Mock Authentication**: Use any email with password "password" to login
- **Static Projects**: Comes with pre-loaded sample projects and chapters
- **Simulated API**: All API calls are simulated with realistic delays
- **Local Storage**: Data persists using browser local storage

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd ebook
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser to `http://localhost:5173`

### Default Login Credentials

You can login with any of these users:
- **Email**: `john@example.com` | **Password**: `password`
- **Email**: `jane@example.com` | **Password**: `password`  
- **Email**: `alice@example.com` | **Password**: `password`

Or register a new account with any email and the password "password".

## Project Structure

```
src/
├── components/          # React components
├── services/           # Static API service with mock data
├── store/             # Zustand state management
├── types/             # TypeScript type definitions
├── hooks/             # Custom React hooks
└── utils/             # Utility functions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Static Data

The app includes:
- **3 Sample Users** with different roles and permissions
- **2 Pre-loaded Projects** including "The Great Adventure" with sample chapters
- **Collaboration Data** showing mock collaborators and activities
- **Realistic Content** including sample chapters with rich text

## Export Feature

Projects can be exported to HTML format. The export includes:
- Project title and author information
- All chapters with formatted content
- Basic styling for readability
- Automatic download as HTML file

## Technologies Used

- **React 18** - Frontend framework
- **TypeScript** - Type safety
- **Zustand** - State management
- **Tailwind CSS** - Styling
- **Quill** - Rich text editor
- **Lucide React** - Icons
- **Vite** - Build tool

## Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Development Notes

This static version maintains the same UI/UX as the original backend-connected version but:
- All data is stored in memory and localStorage
- API calls are simulated with realistic delays
- No actual server communication occurs
- Export downloads are generated client-side

Perfect for demos, development, and offline usage! 