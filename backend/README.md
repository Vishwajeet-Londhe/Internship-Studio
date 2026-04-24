# Backend Setup

## 1. Create `backend/.env`

Copy:

```bash
copy .env.example .env
```

Or create the file manually with:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=internship_chat
DB_USER=root
DB_PASSWORD=1234
DB_CHARSET=utf8mb4
```

## 2. Create The Database

Run:

- `sql/schema.sql`

## 3. Start The Backend

```bat
run.bat
```

If you want to run it manually:

```bash
php start.php
php -S localhost:8000 -t public
```

## 4. Backend URL

- `http://localhost:8000/api`
