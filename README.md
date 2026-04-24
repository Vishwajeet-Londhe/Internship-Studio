<img width="1920" height="1200" alt="image" src="https://github.com/user-attachments/assets/f2c82ec1-6dd1-43b0-85a6-f753caa15cb5" /># Real-Time Chat Application
<img width="1920" height="1200" alt="image" src="https://github.com/user-attachments/assets/82ff0bf8-004a-4edd-97f0-e22b801933aa" />
<img width="1920" height="1200" alt="image" src="https://github.com/user-attachments/assets/c413a22b-86cc-4a7f-a34f-9b901579ded1" />
<img width="1920" height="1200" alt="image" src="https://github.com/user-attachments/assets/b50cf5f0-b3db-4983-a8ab-fca1ecc09d64" />


This project is a real-time chat application built with:

- Frontend: React + Vite + TypeScript
- Backend: PHP
- Database: MySQL

## 1. Clone The Project

```bash
git clone <your-repository-url>
cd "Internship Studio"
```

## 2. Create The Environment Files

Create these two files:

- `backend/.env`
- `frontend/.env`

You do not need a root `.env` file for this project.

You can copy the example files:

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

If you are not on Windows, create them manually with the values below.

### `backend/.env`

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=internship_chat
DB_USER=root
DB_PASSWORD=1234
DB_CHARSET=utf8mb4
```

Change `DB_PASSWORD` to your own MySQL password if needed.

### `frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

## 3. Create The Database

Open MySQL or phpMyAdmin and run:

- `backend/sql/schema.sql`

This will create the `internship_chat` database and required tables.

## 4. Start The Backend

Open a terminal inside `backend` and run:

```bat
run.bat
```

This checks the database connection first and then starts the PHP server.

Backend URL:

- `http://localhost:8000/api`

## 5. Start The Frontend

Open another terminal inside `frontend` and run:

```bash
npm install
npm run dev
```

Frontend URL:

- `http://localhost:5173`

## 6. Demo Login

Use any of these demo accounts:

- `alex@chat.com` / `123456`
- `nina@chat.com` / `123456`
- `rahul@chat.com` / `123456`
- `sana@chat.com` / `123456`

## 7. Project Structure

- `backend/` contains the PHP API and MySQL setup
- `frontend/` contains the React application

## 8. Useful Notes

- If you change any value inside `frontend/.env`, restart `npm run dev`
- If MySQL credentials are wrong, `backend/run.bat` will stop before starting the server
- If port `5173` is busy, Vite may start on another port, but the backend CORS is currently set for `5173`
