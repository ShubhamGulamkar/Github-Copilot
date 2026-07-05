# Expense Management App

A full-stack expense management application built with Node.js/Express backend, SQLite database, and vanilla HTML/CSS/JavaScript frontend.

## Features

- **User Authentication**: Secure login and registration with JWT tokens
- **Expense Tracking**: Add, edit, and delete expenses with categories and descriptions
- **Category Management**: Create and organize custom expense categories with colors
- **Budget Management**: Set monthly budgets for each category and track spending
- **Reports & Analytics**: 
  - Monthly and yearly expense summaries
  - Visual charts showing spending patterns
  - Export reports to CSV and PDF formats
- **Dashboard**: Quick overview of current month's expenses and budget status
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

## Project Structure

```
expense-management-app/
├── backend/
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js              # User authentication endpoints
│   │   ├── expenses.js          # Expense management endpoints
│   │   ├── categories.js        # Category management endpoints
│   │   ├── budgets.js           # Budget management endpoints
│   │   └── reports.js           # Reports and export endpoints
│   ├── database.js              # SQLite database setup and helpers
│   ├── server.js                # Express server configuration
│   ├── package.json             # Backend dependencies
│   └── .env.example             # Environment variables template
└── frontend/
    ├── assets/
    │   ├── styles.css           # Application styles
    │   └── app.js               # Frontend JavaScript logic
    └── index.html               # Main HTML file
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd expense-management-app/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the template:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration (change `JWT_SECRET` for production):
```
PORT=5000
JWT_SECRET=your_jwt_secret_key_here_change_in_production
NODE_ENV=development
```

5. Start the backend server:
```bash
npm start
```

The server will run on `http://localhost:5000`

### Frontend Setup

The frontend is served by the backend server, so no separate setup is required. Simply open your browser and navigate to:
```
http://localhost:5000
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Expense Endpoints
- `GET /api/expenses` - Get all expenses (supports filters: startDate, endDate, category_id)
- `POST /api/expenses` - Create new expense
- `GET /api/expenses/:id` - Get single expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense

### Category Endpoints
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Budget Endpoints
- `GET /api/budgets` - Get all budgets
- `GET /api/budgets/progress/:month/:year` - Get budget progress for a specific month
- `POST /api/budgets` - Set budget
- `DELETE /api/budgets/:id` - Delete budget

### Report Endpoints
- `GET /api/reports/summary/:month/:year` - Get monthly expense summary
- `GET /api/reports/yearly/:year` - Get yearly expense summary
- `GET /api/reports/export/csv/:month/:year` - Export expenses to CSV
- `GET /api/reports/export/pdf/:month/:year` - Export expenses to PDF

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

### Categories Table
```sql
CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#3498db',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
)
```

### Expenses Table
```sql
CREATE TABLE expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    is_recurring INTEGER DEFAULT 0,
    recurring_frequency TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
)
```

### Budgets Table
```sql
CREATE TABLE budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    limit_amount REAL NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    UNIQUE(user_id, category_id, month, year)
)
```

## Technologies Used

### Backend
- **Express.js**: Web framework
- **SQLite3**: Database
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT authentication
- **CORS**: Cross-Origin Resource Sharing
- **pdfkit**: PDF generation
- **csv-writer**: CSV export

### Frontend
- **Vanilla JavaScript**: No framework dependencies
- **HTML5**: Structure
- **CSS3**: Styling and animations
- **Chart.js**: Data visualization

## Future Enhancements

- [ ] Recurring expenses automation
- [ ] Multi-currency support
- [ ] Email notifications for budget alerts
- [ ] Expense sharing and splitting
- [ ] Mobile app (React Native)
- [ ] Advanced analytics and forecasting
- [ ] Integration with banking APIs
- [ ] Dark mode
- [ ] Category templates
- [ ] Receipt image upload

## Security Considerations

- Passwords are hashed with bcryptjs
- JWT tokens are used for authentication
- SQL queries use parameterized statements to prevent SQL injection
- CORS is configured for secure cross-origin requests
- Environment variables for sensitive configuration

## License

MIT License

## Support

For issues or questions, please open an issue in the repository.

## Development Tips

### Running in Development Mode

For automatic server restart on file changes, install nodemon:
```bash
npm install --save-dev nodemon
npm run dev
```

### Testing the API

You can use tools like Postman or curl to test the API endpoints directly.

Example login request:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### Database Reset

To reset the database, simply delete the `expenses.db` file in the backend directory. It will be recreated on the next server start.

## Performance Tips

- Use date filters when fetching large amounts of expenses
- Regularly archive old expenses or export to file for backup
- Consider adding database indexes for frequently queried columns
- Implement pagination for expense lists in future versions
