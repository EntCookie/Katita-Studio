<div align="center">
  <h1>💅 KatitaStudio · Glam & Glow Studio</h1>
  <p>Sistema web full-stack para gestión de reservas, fichas de clientas, fidelización y notificaciones Web Push.</p>

  <p>
    <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
    <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
    <img src="https://img.shields.io/badge/Django_REST-092E20?style=for-the-badge&logo=django&logoColor=white" />
    <img src="https://img.shields.io/badge/PostgreSQL-Neon-00E599?style=for-the-badge&logo=neon&logoColor=black" />
    <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" />
    <img src="https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white" />
  </p>
</div>

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    $env:DEBUG="1"
    python manage.py makemigrations clientas
    python manage.py migrate
    python manage.py createsuperuser   # cuenta de la dueña; el link para clientas es /reservar
    python manage.py runserver
---

## ✨ Funcionalidades principales

* **Reservas online:** Flujo intuitivo para clientas mediante enlace directo (`/?reservar`).
* **Panel de administración:** Gestión de agenda, bloqueos de horarios y control de reservas para la dueña.
* **Fichas de clientas:** Registro e historial accesible mediante código único.
* **Sistema de fidelización:** Ruleta de premios sincronizada con el backend.
* **Notificaciones Web Push:** Alertas en tiempo real implementadas con Service Workers y claves VAPID.

---

## 🗂️ Estructura del proyecto

```text
Katita-Studio/
├── backend/    # API REST con Django + DRF + Gunicorn
└── frontend/   # SPA con React + Vite + Service Worker
