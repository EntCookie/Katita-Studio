# Studio de uñas y pestañas (React + Django REST)

## Local (PowerShell)
Backend:

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    $env:DEBUG="1"
    python manage.py makemigrations clientas
    python manage.py migrate
    python manage.py createsuperuser   # cuenta de la dueña; el link para clientas es /?reservar
    python manage.py runserver

Frontend (otra terminal):

    cd frontend
    npm install
    npm run dev

## Despliegue
Primero sube a Git las migraciones (`backend/clientas/migrations`) y `package-lock.json`.

- Neon: crea una base de datos Postgres y copia su URL.
- Render (Root Directory `backend`):
  - Build: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`
  - Start: `gunicorn config.wsgi:application`
  - Variables: `SECRET_KEY` (larga y aleatoria), `DATABASE_URL`, `ALLOWED_HOSTS` (tu-api.onrender.com), `CORS_ORIGINS` (https://tu-front.vercel.app). No definas `DEBUG`.
- Vercel (Root Directory `frontend`): variable `VITE_API_URL=https://tu-api.onrender.com/api`.
- Cuenta de la dueña en producción: en tu PC, define `$env:DATABASE_URL` con la URL de Neon y ejecuta `python manage.py createsuperuser`.
