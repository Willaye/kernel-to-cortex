# Chapter 62: Python Web Frameworks: Django, Django REST Framework and Flask

Chapter 26 taught you FastAPI, the modern way to build a typed JSON API in Python. FastAPI is young. Most Python web code running in companies today was written with two older frameworks: **Django** and **Flask**. Banks, newspapers, hospitals, universities and government offices run large Django systems. Many data and machine learning teams wrap their models in small Flask services. When you join a Python team, or take a freelance job to fix an existing app, there is a very good chance that the code base uses one of them. You need to read that code with confidence, not just recognise the names.

The two frameworks start from opposite ideas. Django gives you almost everything in one package: an ORM, migrations, an admin panel, user accounts, templates, forms and security defaults. Flask gives you routing, requests, responses and templates, and lets you pick every other piece yourself. **Django REST Framework** (DRF) is the add-on that turns Django into a JSON API framework, with serializers, viewsets, routers, authentication, permissions, pagination and throttling. Knowing all three, and knowing where FastAPI (Chapter 26) and NestJS (Chapters 23 and 24) fit next to them, lets you choose the right tool for each project and explain that choice to a client or an interviewer.

This chapter goes from the first `startproject` command to a production deployment. You will build models and queries with the Django ORM, write and run migrations, configure the admin, render templates, build a REST API with DRF, secure it with JWT and permissions, build a Flask service with the app factory and blueprints, test everything with pytest, and deploy with Gunicorn and Docker. The chapter ends with a complete **hospital appointments API** that stops two patients from booking the same slot, even when their requests arrive at the same moment. All the code in this chapter was run against Django 6.1, DRF 3.18 and Flask 3.1, the current stable releases at the time of writing.

**What you will learn in this chapter**

- The problem Django, DRF and Flask each solved, and how WSGI and ASGI connect them to a web server
- Creating a Django project, the role of every generated file and the most important settings
- Apps, URL routing, function views and the request and response cycle with middleware
- Models, fields, relations, constraints and the Django ORM: QuerySets, lookups, `Q` and `F`, aggregation, `select_related`, `prefetch_related`, the new fetch modes and transactions
- Migrations: `makemigrations`, `migrate`, `sqlmigrate`, data migrations and safe changes in production
- The Django admin as a back-office tool, and how to lock it down
- Templates, forms, class-based views, template partials and htmx
- DRF serializers, validation, generic views, viewsets, routers, filtering, pagination, throttling and OpenAPI docs
- Authentication and permissions: sessions, JWT, permission classes, object-level checks and queryset scoping
- Async views and the built-in background Tasks framework
- Flask: routes, the request and application contexts, the app factory, blueprints, Flask-SQLAlchemy and Flask-Migrate
- Testing Django, DRF and Flask with pytest
- Deploying with Gunicorn or Uvicorn, WhiteNoise, Docker and `check --deploy`
- How Django, Flask, FastAPI and NestJS compare, and when to choose each

> **Analogy:** Think of building a hospital. **Django** is a fully built hospital that you move into: wards, a records room, a reception desk, locks on the doors and a manager's office are already there, and you arrange the rooms for your own departments. **Django REST Framework** is a modern enquiry counter added to that hospital, where other systems (a mobile app, a lab machine, a pharmacy) send requests in a standard format and get standard answers. **Flask** is an empty clinic room with good walls, a door and electricity. You choose the furniture, the filing cabinet and the lock yourself. **FastAPI** is a newer clinic room that comes with a smart enquiry counter built in. We will come back to this hospital throughout the chapter.

## 62.1 Python web frameworks and the problems they solved

### What a web framework does

Every web backend does the same few jobs. It reads an HTTP request, finds the code that should handle that URL, runs it, talks to a database, and returns an HTTP response. Around that core sit many repeated tasks: checking who the user is, validating input, protecting against attacks, logging, sending emails and changing the database schema safely. A **web framework** is a library that does the repeated parts for you, so your own code only describes what is special about your app.

Python frameworks connect to a web server through a standard interface. Chapter 26 (section 26.11) introduced both:

- **WSGI** (Web Server Gateway Interface, PEP 3333) is the older standard. Your app is a normal function that receives one request and returns one response. A server such as **Gunicorn** runs several worker processes, and each one handles one request at a time. Classic Django and Flask are WSGI apps.
- **ASGI** (Asynchronous Server Gateway Interface) is the async successor. Your app is an `async` callable, so one process can wait on thousands of slow requests, WebSockets or streams at once. A server such as **Uvicorn** runs it. FastAPI is ASGI only. Django supports both WSGI and ASGI.

```text
  Browser / Flutter app / Next.js
              │  HTTPS
              ▼
           Nginx            (TLS, static files, buffering)
              │  HTTP
              ▼
  Gunicorn (WSGI) or Uvicorn (ASGI)
              │  calls the app object
              ▼
  Django  config.wsgi:application   or   Flask  create_app()
              │
              ▼
          PostgreSQL
```

> **Key idea:** Django and Flask never listen on a network port in production. A separate server program (Gunicorn or Uvicorn) accepts connections and calls your framework through WSGI or ASGI. The development servers (`runserver`, `flask run`) are only for your laptop.

### Batteries included versus micro

The biggest design choice in a framework is how much it decides for you.

| | Django | Flask | FastAPI |
|---|---|---|---|
| First release | 2005 | 2010 | 2018 |
| Style | "Batteries included" | Micro framework | Micro framework with typed validation |
| ORM | Built in (Django ORM) | Your choice, usually SQLAlchemy | Your choice, usually SQLAlchemy |
| Migrations | Built in | Flask-Migrate (Alembic) | Alembic |
| Admin panel | Built in | Flask-Admin (add-on) | None built in |
| Auth and users | Built in | Flask-Login and others | You build it (Chapter 26) |
| JSON APIs | DRF or Django Ninja | Plain views or extensions | Built in, with OpenAPI docs |
| Server interface | WSGI and ASGI | WSGI (async views run in a thread) | ASGI |

**Batteries included** means the framework ships with the parts most sites need and makes them work together. **Micro** means the core is small and you add extensions. Neither is better. A hospital back office with fifty database tables, staff accounts and an admin screen fits Django. A small service that wraps one machine learning model fits Flask or FastAPI.

> **The problem it solved:** In 2003 two web developers at the **Lawrence Journal-World**, a local newspaper in Kansas in the United States, **Adrian Holovaty** and **Simon Willison**, were building news sites in PHP under tight newsroom deadlines. Every new site repeated the same work: database tables, an editing interface for journalists, URL handling and templates. They wrote a Python framework to do that work once, and **Jacob Kaplan-Moss** joined soon after. The newspaper released it as open source in July 2005 and named it **Django**, after the jazz guitarist Django Reinhardt. Its slogan, "the web framework for perfectionists with deadlines", describes the original problem: build correct, complete sites quickly.

> **From the past:** Django's admin panel exists because of journalists. At the Lawrence Journal-World, reporters and editors needed to enter stories, sports scores and event listings into the database every day, and the developers did not want to build a new editing screen for every site. So Django generated the editing screens automatically from the model definitions. When Django was released in 2005, that automatic admin was the feature that surprised people most, because other frameworks made you write those forms by hand. The lesson: a framework designed inside a real business, around a real repeated pain, often produces the features that last. Twenty years later the admin is still one of the main reasons teams choose Django.

> **In one line:** A Python web framework turns HTTP requests into calls to your code; Django gives you the whole building, Flask gives you one room, and both speak to the server through WSGI or ASGI.

## 62.2 Installing Django and your first project

### Creating the project

Use a virtual environment for every project, as Chapter 26 (section 26.2) explained. With **uv**, the fast package manager from that chapter:

```bash
uv init hospital && cd hospital      # pyproject.toml, .python-version
uv add django                        # installs Django into .venv, records it in uv.lock
uv run django-admin --version        # 6.1.x

# Create the project in the CURRENT folder (note the final dot).
uv run django-admin startproject config .
uv run python manage.py runserver    # http://127.0.0.1:8000
```

With plain pip the same steps are `python -m venv .venv`, `source .venv/bin/activate`, `pip install django` and `django-admin startproject config .`. In the rest of the chapter, commands are written as `python manage.py ...`. With uv, put `uv run` in front.

> **Tip:** Name the project package `config` (or `core`) and put the final `.` on the command. Without the dot, Django creates an extra outer folder with the same name as the inner one, `hospital/hospital/settings.py`, which confuses many beginners. With `config .` the settings are clearly at `config/settings.py`.

Open the browser at `http://127.0.0.1:8000` and you see Django's welcome page. The terminal also warns that you have "unapplied migrations". You will fix that in section 62.5.

### The project layout

```text
hospital/
├── manage.py            command-line entry point for this project
├── pyproject.toml       dependencies (uv) or requirements.txt (pip)
├── config/              the project package: settings and wiring only
│   ├── __init__.py      makes config a Python package
│   ├── settings.py      every setting: apps, database, security, time zone
│   ├── urls.py          the root URL table
│   ├── asgi.py          ASGI entry point: config.asgi:application
│   └── wsgi.py          WSGI entry point: config.wsgi:application
└── appointments/        an "app": one feature area (created below)
    ├── __init__.py
    ├── admin.py         registers models with the admin panel
    ├── apps.py          AppConfig: the app's name and start-up hooks
    ├── migrations/      generated schema change files, committed to Git
    │   └── __init__.py
    ├── models.py        database tables as Python classes
    ├── tests.py         tests (we will use a tests/ folder instead)
    └── views.py         functions or classes that handle requests
```

`manage.py` is a small script that sets the environment variable `DJANGO_SETTINGS_MODULE=config.settings` and then runs Django's command-line tool. Every Django command goes through it: `runserver`, `startapp`, `makemigrations`, `migrate`, `createsuperuser`, `shell`, `test`, `collectstatic` and `check`.

### A Django project is made of apps

A **project** is the whole website: settings plus URL wiring. An **app** is a Python package for one feature area, with its own models, views, admin and migrations. A hospital project might have `accounts`, `appointments`, `billing` and `labs` apps. Apps can be reused across projects: `django.contrib.admin` and `django.contrib.auth` are apps that ship with Django.

```bash
python manage.py startapp accounts
python manage.py startapp appointments
```

An app does nothing until you add it to `INSTALLED_APPS` in the settings.

> **Difference:** **Django project vs Django app.** The project is the deployable unit: one `settings.py`, one root `urls.py`, one database configuration. An app is a feature module inside it, roughly like a NestJS module (Chapter 23). One project contains many apps, and a well-written app can be copied into another project. A good rule is that you should be able to describe an app in one short sentence: "appointments books and cancels doctor visits".

### settings.py, field by field

Here are the settings that `startproject` generates in Django 6.1, with what each one does:

| Setting | What it controls |
|---|---|
| `BASE_DIR` | The project folder, used to build other paths |
| `SECRET_KEY` | Signs sessions, password reset links and CSRF tokens. Must be secret and long in production |
| `DEBUG` | `True` shows detailed error pages with code and settings. Must be `False` in production |
| `ALLOWED_HOSTS` | Domain names this site may serve, which blocks Host header attacks |
| `INSTALLED_APPS` | Every app Django loads: models, admin, templates, migrations |
| `MIDDLEWARE` | The ordered list of layers every request and response passes through |
| `ROOT_URLCONF` | The module with the root URL table, `config.urls` |
| `TEMPLATES` | Template engine and where to look for templates |
| `WSGI_APPLICATION` | The WSGI entry point used by `runserver` |
| `DATABASES` | Database engine and connection details. SQLite by default |
| `AUTH_PASSWORD_VALIDATORS` | Rules for new passwords: length, common passwords, similarity |
| `LANGUAGE_CODE`, `TIME_ZONE` | Default language and time zone, for example `en-gb` and `Asia/Karachi` |
| `USE_I18N`, `USE_TZ` | Translation on, and time-zone-aware datetimes stored in UTC |
| `STATIC_URL` | URL prefix for CSS, JavaScript and images |
| `MAILERS` | New in 6.1: named email backends, like `DATABASES` for email |

Two defaults changed recently. Since Django 6.0 every model gets a 64-bit `BigAutoField` primary key by default, so the old `DEFAULT_AUTO_FIELD` line is gone. Django 6.1 adds the `MAILERS` setting, which will replace `EMAIL_BACKEND` in a future release.

Never keep secrets in `settings.py`. Read them from environment variables, as Chapter 8 (Anatomy of a Project) recommended for `.env` files. This version of the top of the settings file is safe for both your laptop and a server:

```python
# config/settings.py (top of file)
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

PRODUCTION = os.environ.get("DJANGO_ENV") == "production"
# In production the key MUST come from the environment; a missing key crashes on start.
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"] if PRODUCTION else "dev-only-insecure-key"
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1" and not PRODUCTION
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "accounts",          # our apps go after Django's own
    "appointments",
]

TIME_ZONE = "Asia/Karachi"
USE_TZ = True            # store UTC in the database, convert for display
```

Run with `DJANGO_DEBUG=1 python manage.py runserver` on your laptop to see the debug pages.

> **Warning:** Never run a public server with `DEBUG = True`. Django's debug page shows the full stack trace, local variables, the SQL queries and most of your settings to anyone who triggers an error. Django hides values whose names look secret, such as `SECRET_KEY` and `PASSWORD`, but a database URL or an API key under another name can still leak. Always read `DEBUG` from the environment, and make production the safe default.

### Start with a custom user model

Before your first migration, create your own user model, even if it adds nothing yet. Changing the user model after tables exist is one of the hardest migrations in Django.

```python
# accounts/models.py
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Custom user model. Empty today, but easy to extend later."""
```

```python
# config/settings.py
AUTH_USER_MODEL = "accounts.User"
```

From now on, refer to the user model as `settings.AUTH_USER_MODEL` in model fields and as `get_user_model()` in other code, never as `django.contrib.auth.models.User`.

> **Common mistake:** Starting a project with Django's built-in `User` and deciding six months later that you need a phone number login, a role field or an email-only login. By then, other tables have foreign keys to `auth_user`, and switching `AUTH_USER_MODEL` means rewriting migrations by hand. The Django documentation itself recommends a custom user model for every new project. It costs three lines on day one.

> **In one line:** A Django project is settings plus URL wiring, apps hold the features, `manage.py` runs every command, and secrets come from the environment, never from the code.

## 62.3 URLs, views and the request cycle

### Your first views

A **view** is a function (or class) that receives an `HttpRequest` and returns an `HttpResponse`. This is the same job as an Express handler in Chapter 22 or a NestJS controller method in Chapter 23.

```python
# appointments/web.py
from django.http import HttpRequest, JsonResponse
from django.shortcuts import get_object_or_404

from .models import Doctor


def health(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"status": "ok"})


def doctor_detail(request: HttpRequest, doctor_id: int) -> JsonResponse:
    # get_object_or_404 turns "no such row" into an HTTP 404 instead of a crash.
    doctor = get_object_or_404(Doctor.objects.select_related("user", "department"), pk=doctor_id)
    return JsonResponse({
        "id": doctor.id,
        "name": doctor.user.get_full_name(),
        "department": doctor.department.name,
    })
```

The `Doctor` model is defined in section 62.4. Views are connected to URLs in `urls.py`:

```python
# config/urls.py
from django.contrib import admin
from django.urls import path

from appointments import web

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", web.health, name="health"),
    path("doctors/<int:doctor_id>.json", web.doctor_detail, name="doctor-json"),
]
```

`<int:doctor_id>` is a **path converter**. It matches digits, converts them to an `int` and passes them to the view as the keyword argument `doctor_id`. The built-in converters are `str` (anything except `/`), `int`, `slug`, `uuid` and `path` (anything, including `/`). The `name` lets you build URLs without hard-coding them: `reverse("doctor-json", args=[5])` in Python and `{% url 'doctor-json' 5 %}` in templates both give `/doctors/5.json`.

As the project grows, each app gets its own `urls.py`, and the root file includes it with a prefix:

```python
# config/urls.py
from django.urls import include, path

urlpatterns = [
    path("api/", include("appointments.urls")),   # every URL in that file starts with api/
]
```

> **Common mistake:** Forgetting the trailing slash. Django's `CommonMiddleware` has `APPEND_SLASH = True`, so a GET to `/health` is redirected to `/health/`. That works for browsers, but a POST to `/api/appointments` (no slash) cannot be redirected without losing its body, so Django raises an error in debug mode and the client sees a failure. Pick one style, keep it everywhere and make your Flutter and Next.js clients use exactly the same URLs.

### The request cycle and middleware

**Middleware** is a chain of layers that wraps every view. Each layer can look at the request before the view runs and at the response after it. This is the same idea as Express middleware (Chapter 22) and NestJS middleware and interceptors (Chapter 23).

```text
 request ──► SecurityMiddleware      (HTTPS redirect, security headers)
             SessionMiddleware       (loads request.session from a cookie)
             CommonMiddleware        (APPEND_SLASH, ALLOWED_HOSTS checks)
             CsrfViewMiddleware      (blocks forged form posts)
             AuthenticationMiddleware(sets request.user)
             MessageMiddleware       (one-time flash messages)
             XFrameOptionsMiddleware (anti-clickjacking header)
                     │
                     ▼
             URL resolver ──► view(request, **kwargs) ──► HttpResponse
                     │
 response ◄──────────┘  (passes back up through the same layers, reversed)
```

Order matters. `AuthenticationMiddleware` needs the session, so it must come after `SessionMiddleware`. Your own middleware is a function that takes `get_response` and returns an inner function `middleware(request)`, which can change the request, call `get_response(request)` and change the response, for example to add a timing header or log slow requests.

> **In one line:** A URL pattern picks a view, the view turns a request into a response, and middleware wraps every request on the way in and every response on the way out.

## 62.4 Models and the Django ORM

### Models are tables

A **model** is a Python class that describes one database table. Each attribute is a column. The **ORM** (object-relational mapper, Chapter 31) turns Python method calls into SQL and rows back into Python objects. Here are the models for the hospital system used in the rest of the chapter:

```python
# appointments/models.py
from django.conf import settings
from django.db import models
from django.db.models import Q


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self) -> str:
        return self.name


class Doctor(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="doctor_profile"
    )
    department = models.ForeignKey(
        Department, on_delete=models.PROTECT, related_name="doctors"
    )
    specialty = models.CharField(max_length=100)
    slot_minutes = models.PositiveSmallIntegerField(default=15)

    def __str__(self) -> str:
        return f"Dr {self.user.get_full_name()} ({self.specialty})"


class Patient(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="patient_profile"
    )
    mrn = models.CharField("medical record number", max_length=20, unique=True)
    date_of_birth = models.DateField()
    phone = models.CharField(max_length=20)

    def __str__(self) -> str:
        return f"{self.user.get_full_name()} [{self.mrn}]"


class Appointment(models.Model):
    class Status(models.TextChoices):
        BOOKED = "booked", "Booked"          # value stored in the DB, label shown to people
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    doctor = models.ForeignKey(Doctor, on_delete=models.PROTECT, related_name="appointments")
    patient = models.ForeignKey(Patient, on_delete=models.PROTECT, related_name="appointments")
    starts_at = models.DateTimeField()
    reason = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=10, choices=Status, default=Status.BOOKED)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts_at"]
        indexes = [models.Index(fields=["doctor", "starts_at"])]
        constraints = [
            # A partial unique index: only ONE booked appointment per doctor per start time.
            models.UniqueConstraint(
                fields=["doctor", "starts_at"],
                condition=Q(status="booked"),
                name="one_booking_per_doctor_slot",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.patient} with {self.doctor} at {self.starts_at:%Y-%m-%d %H:%M}"
```

How to read it:

- Django adds an `id` primary key column automatically (a `BigAutoField`).
- `CharField` needs a `max_length`. `DateField`, `DateTimeField`, `PositiveSmallIntegerField` and many more map to the matching SQL types. The full list includes `TextField`, `BooleanField`, `DecimalField` (always use it for money), `EmailField`, `UUIDField`, `JSONField` and `GeneratedField`.
- `ForeignKey` is a many-to-one link and creates a `doctor_id` column. `OneToOneField` is a `ForeignKey` with a unique constraint. `ManyToManyField` creates a join table.
- `on_delete` says what happens to the appointment when its doctor is deleted. `PROTECT` refuses the delete, which is right for medical records. `CASCADE` deletes the children too, and `SET_NULL` clears the link.
- `related_name` names the reverse link: `doctor.appointments.all()` and `user.doctor_profile`.
- `TextChoices` gives a fixed list of values. Since Django 5.0 you can pass the class itself, `choices=Status`.
- `blank=True` means a form may leave the field empty. `null=True` means the database column allows `NULL`. For text fields, use `blank=True` and store empty strings, not `NULL`.
- `Meta` holds table-level options: default ordering, indexes and constraints. Constraints live in the database, so they protect your data even when someone writes SQL by hand.

> **Difference:** **`blank` vs `null`.** `blank=True` is about **validation**: forms, the admin and DRF serializers allow the field to be empty. `null=True` is about the **database**: the column accepts `NULL`. A text field that is optional should be `blank=True` only, so "no value" is always the empty string. A date or a foreign key that is optional needs both, because there is no "empty date". Mixing them up gives you two kinds of empty, `NULL` and `''`, and queries that miss one of them.

> **Difference:** **`on_delete=CASCADE` vs `PROTECT` vs `DB_CASCADE`.** `CASCADE` deletes related rows in Python: Django loads them, sends delete signals and deletes them. `PROTECT` raises `ProtectedError` and deletes nothing. New in Django 6.1, `DB_CASCADE`, `DB_SET_NULL` and `DB_SET_DEFAULT` hand the job to the database's own `ON DELETE` clause, which is faster because Django does not load the rows, but it skips Django's `pre_delete` and `post_delete` signals. For patient records, prefer `PROTECT` plus a status field, because deleting medical history is rarely what anyone wants.

### QuerySets: reading data

Every model has a **manager**, `objects`, that starts queries. A query returns a **QuerySet**: a lazy description of a SQL query. Nothing hits the database until you use the results, for example by looping, slicing, calling `list()`, `count()` or `exists()`.

```python
# python manage.py shell   (Django 5.2+ imports your models automatically)
from datetime import timedelta
from django.db.models import Count, F, Q
from django.db.models.functions import TruncDate
from django.utils import timezone

booked = Appointment.objects.filter(status="booked")   # no SQL yet
print(booked.query)                                     # shows the SQL it will run
upcoming = booked.filter(starts_at__gte=timezone.now()) # still no SQL: QuerySets chain
first_five = upcoming[:5]                               # LIMIT 5, still lazy
for appt in first_five:                                 # NOW the query runs, once
    print(appt)

Appointment.objects.get(pk=1)                # exactly one row, else DoesNotExist or
                                             # MultipleObjectsReturned
Appointment.objects.filter(pk=999).first()   # one row or None
Appointment.objects.filter(patient__mrn="MRN-001").exists()   # SELECT 1 ... LIMIT 1
```

The double underscore `__` does two jobs. It follows relations (`doctor__department__name` joins three tables) and it picks a **lookup**, an operator:

| Lookup | SQL meaning | Example |
|---|---|---|
| `exact` (default) | `=` | `status="booked"` |
| `iexact`, `icontains` | Case-insensitive equal, `ILIKE '%x%'` | `specialty__icontains="cardio"` |
| `in` | `IN (...)` | `status__in=["booked", "completed"]` |
| `gt`, `gte`, `lt`, `lte` | `>`, `>=`, `<`, `<=` | `starts_at__gte=now` |
| `range` | `BETWEEN` | `starts_at__range=(start, end)` |
| `isnull` | `IS NULL` | `reason__isnull=False` |
| `date`, `year`, `month` | Part of a datetime | `starts_at__date=today` |
| `startswith` | `LIKE 'x%'` | `mrn__startswith="MRN-"` |

`filter()` combines its arguments with AND. For OR and NOT, use **`Q` objects**. To compare one column with another, or to update a value without a race, use **`F` expressions**:

```python
# OR and NOT with Q
Appointment.objects.filter(Q(reason__icontains="pain") | Q(patient__mrn="MRN-001"))
Appointment.objects.exclude(status="cancelled")            # NOT
Appointment.objects.filter(~Q(status="cancelled"))         # the same, with Q

# F: let the database do the arithmetic, so two requests cannot overwrite each other
Doctor.objects.filter(pk=7).update(slot_minutes=F("slot_minutes") + 5)
```

### Creating, updating and deleting

```python
cardio = Department.objects.create(name="Cardiology")          # INSERT, returns the object

dept, created = Department.objects.get_or_create(name="Neurology")

appt = Appointment.objects.get(pk=1)
appt.status = Appointment.Status.CANCELLED
appt.save(update_fields=["status"])        # UPDATE only that column

Appointment.objects.filter(starts_at__lt=timezone.now(), status="booked").update(
    status="completed"
)                                           # one UPDATE for many rows, no objects loaded

Department.objects.filter(name="Old wing").delete()
```

### Aggregation and annotation

`aggregate()` returns one summary for the whole QuerySet. `annotate()` adds a computed value to every row, which becomes `GROUP BY` in SQL.

```python
Appointment.objects.aggregate(total=Count("id"))
# {'total': 3}

# Booked appointments per doctor: a JOIN plus GROUP BY.
Doctor.objects.annotate(
    booked=Count("appointments", filter=Q(appointments__status="booked"))
).values("specialty", "booked")
# [{'specialty': 'Cardiologist', 'booked': 3}]

# Appointments per day: values() before annotate() sets the GROUP BY column.
(Appointment.objects.annotate(day=TruncDate("starts_at"))
    .values("day").annotate(n=Count("id")).order_by("day"))
# [{'day': date(2026, 12, 3), 'n': 1}, {'day': date(2026, 12, 4), 'n': 1}, ...]
```

> **Real-world example:** A hospital's reception dashboard could show, for each department, today's booked, completed and cancelled appointments. That is one query: `Department.objects.annotate(booked=Count("doctors__appointments", filter=Q(...)), ...)`. Built this way, the dashboard runs one `GROUP BY` instead of hundreds of small queries, and it still works when the hospital grows from 20 doctors to 400.

### The N+1 problem and how to fix it

The ORM loads related objects **lazily**. Touching `appt.doctor` on an appointment whose doctor is not loaded runs a new query. In a loop, that becomes one query for the list plus one or more per row: the **N+1 problem** from Chapter 31.

```python
# 3 appointments → 7 queries: 1 for the list, then doctor and user for each row.
for appt in Appointment.objects.all():
    print(appt.doctor.user.username)

# select_related: follow ForeignKey / OneToOne with a SQL JOIN → 1 query.
for appt in Appointment.objects.select_related("doctor__user"):
    print(appt.doctor.user.username)

# prefetch_related: for reverse and many-to-many links, one extra query per relation → 2 queries.
for doctor in Doctor.objects.prefetch_related("appointments"):
    print(doctor, [a.starts_at for a in doctor.appointments.all()])
```

These counts were measured with Django's `CaptureQueriesContext` on three appointments. With 300 appointments, the first loop runs about 601 queries and the second still runs one.

Django 6.1 adds **fetch modes**, which change what happens when code touches a field that was not loaded:

```python
from django.db import models

# FETCH_PEERS: when one row needs its doctor, load the doctors for ALL rows from this
# QuerySet at once. Like an automatic prefetch_related → 3 queries here, not 7.
for appt in Appointment.objects.fetch_mode(models.FETCH_PEERS):
    print(appt.doctor.user.username)

# FETCH_RAISE: touching an unloaded field raises FieldFetchBlocked. Use it in tests
# and hot paths to catch accidental N+1 queries early.
appts = Appointment.objects.select_related("doctor").fetch_mode(models.FETCH_RAISE)
```

> **Difference:** **`select_related` vs `prefetch_related`.** `select_related` follows forward `ForeignKey` and `OneToOneField` links with a SQL `JOIN`, so everything comes back in one query. Use it when each row has one related object, like an appointment's doctor. `prefetch_related` runs a separate query per relation and joins the results in Python. Use it for reverse foreign keys and many-to-many links, like a doctor's many appointments, because a JOIN there would repeat the doctor's columns on every appointment row.

> **Common mistake:** Fixing N+1 in the view but not in the serializer or template. A DRF serializer field such as `source="doctor.user.get_full_name"` or a template that prints `{{ appointment.doctor }}` triggers the same lazy loads, one per row. The query count looks fine in a quick test with two rows and explodes in production. The fix is to put `select_related` or `prefetch_related` in the view's `get_queryset()`, and to check the query count in tests with `django_assert_num_queries` (pytest-django) or `assertNumQueries`.

### Transactions and locking

By default Django runs in **autocommit** mode: every query is its own transaction. When several writes must succeed or fail together, wrap them in `transaction.atomic()`. To stop two requests changing the same row at once, lock it with `select_for_update()`, which adds `FOR UPDATE` to the SQL (Chapter 29 explains row locks).

```python
# wallet/models.py and wallet/services.py, shown together
from decimal import Decimal

from django.db import models, transaction
from django.db.models import F


class Account(models.Model):
    owner = models.CharField(max_length=100)
    balance = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))


def transfer(from_id: int, to_id: int, amount: Decimal) -> None:
    with transaction.atomic():                               # BEGIN ... COMMIT or ROLLBACK
        # Lock both rows in a fixed order (by id) so two transfers cannot deadlock.
        accounts = {
            a.id: a for a in Account.objects.select_for_update().filter(id__in=[from_id, to_id])
            .order_by("id")
        }
        source, target = accounts[from_id], accounts[to_id]
        if source.balance < amount:
            raise ValueError("Insufficient funds")
        source.balance = F("balance") - amount
        target.balance = F("balance") + amount
        source.save(update_fields=["balance"])
        target.save(update_fields=["balance"])
```

> **Real-world example:** A wallet app like JazzCash or Easypaisa could keep an `Account` model with a `DecimalField` balance and a `LedgerEntry` model that records every movement. The `transfer` function above, plus a ledger insert inside the same `atomic()` block, guarantees that money is never created or lost even if the server crashes halfway: either both balances and the ledger rows change, or none do. Real payment systems add idempotency keys so that a retried request does not transfer twice (Chapter 24 covered idempotent APIs).

### Raw SQL, safely

The ORM covers most queries. For the rest, use `raw()` or a cursor, and **always pass values as parameters**, never with string formatting:

```python
from django.db import connection

mrn = request.GET.get("mrn", "")    # inside a view: untrusted input
# Safe: the driver sends mrn separately from the SQL text.
patients = Patient.objects.raw("SELECT * FROM appointments_patient WHERE mrn = %s", [mrn])

with connection.cursor() as cur:
    cur.execute("SELECT count(*) FROM appointments_appointment WHERE status = %s", ["booked"])
    (count,) = cur.fetchone()
```

> **From the past:** In April 2022 the Django team released security fixes (versions 4.0.4, 3.2.13 and 2.2.28) for **CVE-2022-28346**. The ORM's `QuerySet.annotate()`, `aggregate()` and `extra()` methods were open to SQL injection through column aliases when an app passed a crafted dictionary with `**kwargs` expansion, for example `annotate(**request.GET.dict())`. The values were safe, but the dictionary **keys** became SQL aliases. The lesson goes beyond Django: an ORM protects the values you pass, not the names. Never let users choose field names, aliases or ordering columns directly. Map their input through an allow-list such as `{"date": "starts_at", "doctor": "doctor__user__last_name"}` first.

> **In one line:** Models describe tables, QuerySets are lazy SQL that you chain, `__` follows relations and picks operators, and `select_related`, `prefetch_related` and fetch modes stop the N+1 problem.

## 62.5 Migrations

### From models to tables

A **migration** is a Python file that describes one step of schema change: create a table, add a column, add an index. Django writes migration files for you by comparing your models with the previous migrations. You commit those files to Git, and every environment (your laptop, CI, staging, production) applies the same steps in the same order. Chapter 31 explained why this matters, using Prisma Migrate. Django's system was built into the framework in version 1.7 (2014). Before that, most teams used a separate tool called South.

```bash
python manage.py makemigrations          # write new migration files from model changes
python manage.py migrate                 # apply every unapplied migration to the database
python manage.py showmigrations          # [X] applied, [ ] not applied
python manage.py sqlmigrate appointments 0001   # print the SQL a migration will run
python manage.py migrate appointments 0001      # move back (or forward) to a specific step
```

The first `makemigrations` for the hospital models prints:

```text
Migrations for 'accounts':
  accounts/migrations/0001_initial.py
    + Create model User
Migrations for 'appointments':
  appointments/migrations/0001_initial.py
    + Create model Department
    + Create model Doctor
    + Create model Patient
    + Create model Appointment
```

`sqlmigrate` shows exactly what the database will receive. The end of the SQL for `0001` includes the partial unique index from the model's `Meta`:

```sql
CREATE UNIQUE INDEX "one_booking_per_doctor_slot"
    ON "appointments_appointment" ("doctor_id", "starts_at") WHERE "status" = 'booked';
CREATE INDEX "appointment_doctor__60bd67_idx"
    ON "appointments_appointment" ("doctor_id", "starts_at");
```

Each generated file is a `Migration` class with a `dependencies` list (the migrations it must run after) and an `operations` list such as `CreateModel`, `AddField` or `AddConstraint`. The dependencies form a graph, so migrations from different apps run in a correct order. The `django_migrations` table records which migrations have run.

### Data migrations

Sometimes you need to change the data itself, not just the schema: fill a new column, split a name field or fix old phone numbers. Create an empty migration and write a `RunPython` operation:

```bash
python manage.py makemigrations appointments --empty --name normalise_phones
```

```python
# appointments/migrations/0003_normalise_phones.py
from django.db import migrations


def normalise_phones(apps, schema_editor):
    # Use the HISTORICAL model from the migration state, never a direct import.
    Patient = apps.get_model("appointments", "Patient")
    for patient in Patient.objects.filter(phone__startswith="+92").iterator():
        patient.phone = "0" + patient.phone[3:]          # +923001234567 → 03001234567
        patient.save(update_fields=["phone"])


class Migration(migrations.Migration):
    dependencies = [("appointments", "0002_patient_blood_group")]

    operations = [
        # The second function runs on rollback; noop means "nothing to undo".
        migrations.RunPython(normalise_phones, migrations.RunPython.noop),
    ]
```

> **Common mistake:** Importing your model in a data migration with `from appointments.models import Patient`. That imports the model as it is **today**. When someone runs the migrations on a fresh database a year later, the model may have fields that do not exist yet at that point in the history, and the migration crashes. `apps.get_model()` returns the model exactly as it was at that step.

### Safe migrations in production

A migration that locks a large table can take your app offline. Chapter 29 (PostgreSQL in Production) covered the database side. In Django terms:

1. **Add columns as nullable or with a default first.** Since Django 5.0 you can set `db_default=` so the database itself fills existing rows.
2. **Backfill in batches** with a data migration or a management command, not in one giant `UPDATE`.
3. **Then tighten**: make the column `NOT NULL` or add the unique constraint in a later migration.
4. **Create big indexes concurrently** on PostgreSQL with `AddIndexConcurrently` from `django.contrib.postgres.operations`, in a migration that sets `atomic = False`.
5. **Deploy code that works with both schemas** before you remove a column, and remove the column in the next release.

> **Tip:** Run `python manage.py makemigrations --check --dry-run` in CI (Chapter 34). It fails when someone changed a model and forgot to commit the migration, which is one of the most common Django pull-request mistakes.

> **In one line:** `makemigrations` writes the plan from your models, `migrate` carries it out, data migrations use historical models, and big tables change in small, backwards-compatible steps.

## 62.6 The Django admin

### A back office for free

The **admin** is a web interface, generated from your models, where trusted staff can list, search, filter, create, edit and delete records. It needs only a superuser and a few lines per model:

```bash
python manage.py migrate
python manage.py createsuperuser          # asks for username, email and password
python manage.py runserver                # open http://127.0.0.1:8000/admin/
```

```python
# appointments/admin.py
from django.contrib import admin

from .models import Appointment, Department, Doctor, Patient


class AppointmentInline(admin.TabularInline):
    model = Appointment            # edit a doctor's appointments on the doctor's page
    extra = 0
    fields = ["patient", "starts_at", "status"]
    autocomplete_fields = ["patient"]


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    search_fields = ["name"]


@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ["__str__", "department", "slot_minutes"]
    list_filter = ["department"]
    search_fields = ["user__first_name", "user__last_name", "specialty"]
    list_select_related = ["user", "department"]     # avoid N+1 on the list page
    inlines = [AppointmentInline]


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = ["mrn", "__str__", "phone"]
    search_fields = ["mrn", "user__first_name", "user__last_name", "phone"]


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ["starts_at", "doctor", "patient", "status"]
    list_filter = ["status", "doctor__department", "starts_at"]
    search_fields = ["patient__mrn", "patient__user__last_name"]
    date_hierarchy = "starts_at"                     # drill down by year, month, day
    list_select_related = ["doctor__user", "patient__user"]
    actions = ["mark_cancelled"]

    @admin.action(description="Cancel selected appointments")
    def mark_cancelled(self, request, queryset):
        updated = queryset.filter(status=Appointment.Status.BOOKED).update(
            status=Appointment.Status.CANCELLED
        )
        self.message_user(request, f"{updated} appointment(s) cancelled.")
```

`autocomplete_fields = ["patient"]` replaces a drop-down of every patient with a search box. It requires `search_fields` on `PatientAdmin`, which we set. Without it, a hospital with 200,000 patients would load all of them into every appointment form.

### Permissions and staff accounts

Every model automatically gets four permissions: `view`, `add`, `change` and `delete`. A user can open the admin only if `is_staff` is true, and then sees only the models they have permissions for. Put permissions into **groups** such as "Reception" (add and change appointments, view patients) and "Records" (change patients), and add staff to groups rather than giving permissions one by one.

> **Real-world example:** In a hospital, the admin can be the first version of the back office. Receptionists search a patient by MRN or phone, see today's appointments with the date drill-down and cancel no-shows with the bulk action. Doctors stay out of the admin and use the mobile app built on the API. Because the admin comes free with the models, a small team can launch the booking API and the staff tools in the same sprint, then replace parts of the admin with a custom Next.js screen only where staff find it slow.

> **Warning:** The admin can read and change everything its users have permission for, including patient records. Protect it like a bank vault: serve it on a non-obvious path instead of `/admin/`, require strong passwords and two-factor login (packages such as `django-otp` add it), allow it only from the hospital network or a VPN at the Nginx level, and give staff the smallest set of permissions their job needs. Turn on logging of admin actions. Django already records each change in its `LogEntry` table.

> **Difference:** **Django admin vs a custom back office.** The admin is built for trusted internal staff doing data entry on known models. It is fast to build and safe by default, but its screens follow your tables, not your workflows. A custom back office (Next.js plus your API) costs weeks of work but can match a real workflow, such as "check in a patient, print a token, send them to the right room". Most teams start with the admin and replace the busiest screens later.

> **In one line:** The Django admin turns your models into a secure back-office website with search, filters and bulk actions, as long as you guard who can reach it.

## 62.7 Templates, forms and class-based views

Django can render full HTML pages on the server. This is how most Django sites worked before single-page apps, and it is coming back for internal tools thanks to libraries such as **htmx**.

### Templates and inheritance

The **Django Template Language** (DTL) uses `{{ variable }}` for output and `{% tag %}` for logic. A base template defines blocks that child templates fill:

A `templates/base.html` file holds the page skeleton (`html`, `head`, `body` and a header) and marks the replaceable parts as `{% block title %}{% endblock %}` and `{% block content %}{% endblock %}`. A child template extends it and fills the blocks:

```html
<!-- templates/appointments/doctor_list.html -->
{% extends "base.html" %}
{% block title %}Our doctors | {{ block.super }}{% endblock %}
{% block content %}
  <h1>Our doctors</h1>
  <input type="search" name="q" value="{{ request.GET.q }}"
         hx-get="{% url 'doctor-page' %}" hx-target="#results"
         hx-trigger="keyup changed delay:300ms">
  <div id="results">
    {% partialdef results inline %}
      {% for doctor in doctors %}
        {% ifchanged doctor.department %}<h2>{{ doctor.department.name }}</h2>{% endifchanged %}
        <p>Dr {{ doctor.user.get_full_name }}: {{ doctor.specialty }}</p>
      {% empty %}
        <p>No doctors match "{{ request.GET.q }}".</p>
      {% endfor %}
    {% endpartialdef %}
  </div>
{% endblock %}
```

For the `templates/` folder at the project root to be found, set `"DIRS": [BASE_DIR / "templates"]` in the `TEMPLATES` setting. With `APP_DIRS: True`, Django also looks in each app's own `templates/` folder.

Three details matter:

- **Auto-escaping.** Every `{{ }}` output is HTML-escaped, so a patient named `<script>alert(1)</script>` is shown as text, not run. This blocks most cross-site scripting (XSS). Only use the `|safe` filter or `mark_safe()` for HTML you generated yourself.
- **Template partials** (new in Django 6.0). `{% partialdef results inline %}` names a fragment and also renders it in place. Code can then render just that fragment with the name `"appointments/doctor_list.html#results"`.
- **htmx** is a small JavaScript library. The `hx-get`, `hx-target` and `hx-trigger` attributes make the search box fetch new results as the user types and swap them into `#results`, with no hand-written JavaScript. Add it with one `script` tag in the base template.

### Class-based views

A **class-based view** (CBV) is a view written as a class whose methods you override. Django ships generic CBVs for the common pages: `ListView`, `DetailView`, `CreateView`, `UpdateView`, `DeleteView` and `TemplateView`.

```python
# appointments/web.py (continued)
from django.db.models import Q
from django.views.generic import ListView

from .models import Doctor


class DoctorListView(ListView):
    template_name = "appointments/doctor_list.html"
    context_object_name = "doctors"     # the template variable name
    paginate_by = 20

    def get_queryset(self):
        qs = Doctor.objects.select_related("user", "department").order_by("department__name")
        if q := self.request.GET.get("q"):
            qs = qs.filter(Q(user__last_name__icontains=q) | Q(specialty__icontains=q))
        return qs

    def get_template_names(self):
        # An htmx request only needs the results fragment, not the whole page.
        if self.request.headers.get("HX-Request"):
            return [f"{self.template_name}#results"]
        return [self.template_name]
```

```python
# config/urls.py
path("doctors/", web.DoctorListView.as_view(), name="doctor-page"),
```

> **Difference:** **Function-based views vs class-based views.** A function view is plain and explicit: you read it from top to bottom and see everything it does. A class-based view reuses behaviour through inheritance: `ListView` already does the query, pagination and template rendering, and you override only `get_queryset()` or `get_context_data()`. CBVs save code on standard pages, but the logic is spread across parent classes, so a beginner cannot always see what runs. Use function views for unusual logic and CBVs for standard list, detail and form pages. DRF uses the same idea with `APIView` and viewsets.

### Forms and CSRF

A Django **form** validates user input and renders HTML inputs. A **ModelForm** builds the form fields from a model:

```python
# appointments/forms.py
from django import forms

from .models import Appointment


class BookingForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ["doctor", "starts_at", "reason"]     # only these can be set by the user
        widgets = {"starts_at": forms.DateTimeInput(attrs={"type": "datetime-local"})}
```

```python
# appointments/web.py (continued)
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render

from .forms import BookingForm


@login_required
def book(request):
    form = BookingForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        appointment = form.save(commit=False)          # build the object, do not save yet
        appointment.patient = request.user.patient_profile
        appointment.save()
        return redirect("doctor-page")                 # Post/Redirect/Get pattern
    return render(request, "appointments/book.html", {"form": form})
```

```html
<!-- templates/appointments/book.html -->
{% extends "base.html" %}
{% block content %}
  <form method="post">
    {% csrf_token %}
    {{ form.as_div }}
    <button type="submit">Book</button>
  </form>
{% endblock %}
```

`{% csrf_token %}` adds a hidden token that `CsrfViewMiddleware` checks on every POST. It stops **cross-site request forgery** (CSRF), where another website tricks a logged-in user's browser into submitting a form to your site. The `fields` list in the form matters too: only those three fields can come from the user, so nobody can post `status=completed` or another patient's id.

> **Note:** Django 6.0 added built-in **Content Security Policy** support. Add `"django.middleware.csp.ContentSecurityPolicyMiddleware"` to `MIDDLEWARE` and set `SECURE_CSP = {"default-src": [CSP.SELF]}` (with `from django.utils.csp import CSP`). The browser then refuses scripts and styles from any other origin, which limits the damage of any XSS bug that slips through.

> **Looking ahead:** Server-rendered HTML is having a revival. Django 6.0's template partials, htmx and similar "HTML over the wire" tools let a small team build interactive internal tools without a separate React app and API. Expect more Django projects, especially admin panels and dashboards, to choose templates plus htmx, and to keep React or Next.js for public, highly interactive pages. Learn template partials now, because they are the piece that makes this style practical.

> **In one line:** Templates render HTML with auto-escaping, class-based views package the common page patterns, and forms validate input and stop CSRF.

## 62.8 Django REST Framework: serializers

### Why DRF exists

Plain Django can return JSON with `JsonResponse`, as section 62.3 showed. For a real API that a Flutter app or a Next.js site uses, you also need input parsing, validation with clear error messages, conversion between models and JSON, authentication with tokens, permissions, pagination, throttling and documentation. **Django REST Framework** provides all of these on top of Django's models and auth.

> **The problem it solved:** Around 2010 mobile apps and JavaScript front ends wanted JSON, but Django was built to render HTML pages. Teams wrote the same JSON conversion, validation and token checking by hand in every project, or chose between several half-finished API add-ons. **Tom Christie**, a developer in the United Kingdom, started Django REST Framework in 2011. Its big ideas were the **serializer**, which does for JSON what Django's form does for HTML, and the **browsable API**, an HTML page for every endpoint so developers can explore and try the API in a browser. DRF became the standard way to build APIs with Django.

> **From the past:** Before DRF version 3, the project was maintained in Tom Christie's spare time, and its serializers had grown hard to change. He ran a **Kickstarter** campaign to fund full-time work on a rewrite, which raised about £30,000 from companies and individuals, well past its goals. Version 3.0, with faster and simpler serializers, was released on 1 December 2014. The funding later continued as sponsorships through his company, Encode. The lesson for you: the open-source tools your business depends on are maintained by real people, and their funding affects your app's future. Check a package's maintenance and funding before you build a product on it.

Install DRF and its common companions:

```bash
uv add djangorestframework django-filter drf-spectacular djangorestframework-simplejwt
```

```python
# config/settings.py
INSTALLED_APPS += ["rest_framework", "django_filters", "drf_spectacular"]
```

### Serializer and ModelSerializer

A **serializer** converts in both directions. **Serialisation** turns a model instance into Python dicts that become JSON. **Deserialisation** takes incoming JSON, validates it and produces clean data you can save. Here is a plain `Serializer` with every step written out:

```python
# appointments/serializers.py
from rest_framework import serializers

from .models import Department


class DepartmentIn(serializers.Serializer):
    name = serializers.CharField(max_length=100)

    def validate_name(self, value: str) -> str:          # validate_<field> runs per field
        value = value.strip().title()
        if Department.objects.filter(name=value).exists():
            raise serializers.ValidationError("Department already exists.")
        return value                                     # the cleaned value is kept

    def create(self, validated_data: dict) -> Department:  # called by serializer.save()
        return Department.objects.create(**validated_data)
```

Used in a view, the flow is always the same three steps:

```python
serializer = DepartmentIn(data={"name": "  cardiology "})
serializer.is_valid(raise_exception=True)   # raises → DRF returns 400 with the errors
department = serializer.save()              # calls create() → Department "Cardiology"
```

With invalid data, `serializer.errors` holds field-by-field messages, which DRF returns as a 400 response:

```json
{ "name": ["Department already exists."] }
```

Most serializers map closely to a model, so DRF offers **`ModelSerializer`**, which builds the fields, the validators (including unique checks) and `create()`/`update()` from the model:

```python
# appointments/serializers.py
from rest_framework import serializers

from .models import Department, Doctor


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ["id", "name"]


class DoctorSerializer(serializers.ModelSerializer):
    # source= reads through relations; callables such as get_full_name are called.
    name = serializers.CharField(source="user.get_full_name", read_only=True)
    department = DepartmentSerializer(read_only=True)        # nested object in the output

    class Meta:
        model = Doctor
        fields = ["id", "name", "specialty", "department", "slot_minutes"]
```

### The validation order

When you call `is_valid()`, DRF runs checks in a fixed order, and stops collecting for a field at its first error:

1. **Field checks**: type conversion, `required`, `max_length`, `min_value`, choices.
2. **`validate_<field>()`** methods, one field at a time.
3. **Serializer-level validators** from `Meta.validators`, such as `UniqueTogetherValidator`.
4. **`validate(self, attrs)`**, which sees all fields together, for rules that involve several fields.

Rules that involve the database state, such as "this slot is free", belong in `validate()`. Rules that the database must enforce no matter what, such as uniqueness, belong in a model constraint **as well**. Section 62.17 uses both.

> **Difference:** **DRF serializer vs Pydantic model (FastAPI) vs NestJS DTO.** All three describe the shape of request and response data and validate it. A DRF serializer is tied to Django: `ModelSerializer` reads your model fields, and `save()` writes to the database through the ORM. A Pydantic model (Chapter 26) is independent of any database and is driven by Python type hints, so it is faster and works anywhere, but you write the database code yourself. A NestJS DTO (Chapter 23) is a TypeScript class with `class-validator` decorators and is checked by a `ValidationPipe`. If you know one, you know the idea of all three.

> **Common mistake:** Using `fields = "__all__"` on a `ModelSerializer` for a model that is written by clients. Every column becomes writable, so a client can send `"status": "completed"` or `"is_staff": true` and the serializer will happily save it. This is the **mass assignment** problem from Chapter 23. Always list `fields` explicitly, and mark server-controlled fields in `read_only_fields`.

> **In one line:** A serializer turns models into JSON and JSON into validated data; `ModelSerializer` builds most of it from your model, and you add rules in `validate_<field>()` and `validate()`.

## 62.9 DRF views, viewsets and routers

### From `@api_view` to viewsets

DRF gives you several levels of views. Each level writes more for you.

| Level | You write | Typical use |
|---|---|---|
| `@api_view` function | Everything inside the function | One-off endpoints |
| `APIView` class | `get()`, `post()` and other methods | Custom logic per method |
| Generic views, e.g. `ListCreateAPIView` | `queryset` and `serializer_class` | Standard endpoints for one model |
| `ViewSet` / `ModelViewSet` | `queryset` and `serializer_class` | A full resource: list, create, retrieve, update, delete |

With `@api_view(["GET", "POST"])` on a function, you get DRF's `Request` and `Response`. DRF's `Request` wraps Django's request and adds `request.data` (the parsed body for any content type) and `request.query_params`. DRF's `Response` takes Python data and renders it as JSON, or as the browsable HTML page when you open the URL in a browser.

A **viewset** groups all the actions for one resource in one class, and a **router** generates the URLs. The `DoctorViewSet` in section 62.17 is a `ReadOnlyModelViewSet` with a `queryset` and a `serializer_class`, registered with `router.register("doctors", DoctorViewSet, basename="doctor")`. The router creates these routes:

| Method and URL | Viewset action | URL name |
|---|---|---|
| `GET /api/doctors/` | `list` | `doctor-list` |
| `GET /api/doctors/{id}/` | `retrieve` | `doctor-detail` |

A full `ModelViewSet` adds `create` (POST to the list URL), `update` (PUT), `partial_update` (PATCH) and `destroy` (DELETE) on the detail URL. Extra endpoints use the `@action` decorator, for example `POST /api/appointments/{id}/cancel/` in section 62.17.

> **Difference:** **`APIView` vs generic views vs `ModelViewSet`.** `APIView` is like a NestJS controller with handwritten methods: maximum control, more code. Generic views such as `ListCreateAPIView` combine mixins (`ListModelMixin`, `CreateModelMixin`) so you only set the queryset and serializer. `ModelViewSet` puts all five standard actions in one class and needs a router for URLs. Start with a viewset for normal resources. If a resource should not allow some actions, such as deleting appointments, build the viewset from only the mixins you want instead of hiding methods later.

### Filtering, search, ordering and pagination

These are set globally in settings and adjusted per view:

```python
# config/settings.py
REST_FRAMEWORK = {
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",   # ?status=booked
        "rest_framework.filters.SearchFilter",                 # ?search=khan
        "rest_framework.filters.OrderingFilter",               # ?ordering=-starts_at
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
}
```

```python
class DoctorViewSet(viewsets.ReadOnlyModelViewSet):
    ...
    filterset_fields = ["department", "specialty"]
    search_fields = ["user__last_name", "specialty"]
    ordering_fields = ["user__last_name", "slot_minutes"]     # an allow-list, never "__all__"
```

A paginated list response has this shape, which your Flutter or Next.js client reads:

```json
{
  "count": 42,
  "next": "http://localhost:8000/api/doctors/?page=2",
  "previous": null,
  "results": [ { "id": 1, "name": "Ayesha Khan", "...": "..." } ]
}
```

DRF also offers `LimitOffsetPagination` (`?limit=20&offset=40`) and `CursorPagination`, which uses an opaque cursor and stays fast and stable on large, changing tables, which is keyset pagination from Chapter 28 and suits infinite scroll.

> **Real-world example:** An online store like Daraz could expose `GET /api/products/?category=phones&brand=samsung&ordering=price&page=2` with a `ModelViewSet`, `django-filter` for category and brand, `OrderingFilter` limited to price, rating and newest, and cursor pagination for the infinite-scroll mobile feed. The viewset's `get_queryset()` would add `select_related("brand")` and `prefetch_related("images")`, so each page costs three queries whatever its size. Full-text product search would move to a search engine (Chapter 47) once the catalogue grows past what PostgreSQL search handles well.

### Throttling and API docs

**Throttling** limits how many requests a client may make, the same idea as rate limiting in Chapter 24:

```python
REST_FRAMEWORK = {
    # ...
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",     # by IP for anonymous users
        "rest_framework.throttling.UserRateThrottle",     # by user id when logged in
    ],
    "DEFAULT_THROTTLE_RATES": {"anon": "20/minute", "user": "120/minute"},
}
```

DRF stores throttle counts in Django's cache. With several server processes, configure a shared cache such as Redis (`django.core.cache.backends.redis.RedisCache`), or each process counts separately.

For **OpenAPI** documentation, the `drf-spectacular` package reads your serializers and viewsets and produces a schema plus a Swagger UI page. Set `"DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema"` in `REST_FRAMEWORK` and add its two views to the URLs, as `config/urls.py` in section 62.17 does.

You can then generate a typed TypeScript or Dart client from `/api/schema/` with an OpenAPI generator, exactly as with FastAPI's automatic docs in Chapter 26.

> **In one line:** Viewsets bundle the actions for one resource, routers turn them into URLs, and settings switch on filtering, pagination, throttling and OpenAPI docs for every view at once.

## 62.10 Authentication and permissions

### Two separate questions

DRF splits access control into two steps, the same split Chapter 24 made for NestJS guards:

1. **Authentication**: who is this? Each authentication class looks at the request (a session cookie, an `Authorization` header) and sets `request.user`, or leaves an anonymous user.
2. **Permissions**: may this user do this? Each permission class returns `True` or `False`. If authentication failed, DRF returns **401 Unauthorized**. If the user is known but not allowed, DRF returns **403 Forbidden**.

```python
# config/settings.py
from datetime import timedelta

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",   # mobile and SPA clients
        "rest_framework.authentication.SessionAuthentication",         # browsable API, admin users
    ],
    # Closed by default: every view needs a logged-in user unless it says otherwise.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
}
```

```python
# config/urls.py
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns += [
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]
```

`djangorestframework-simplejwt` issues a short-lived **access token** and a longer **refresh token** (Chapter 24 explained the pattern). The client logs in and then sends the access token on every request:

```bash
curl -s -X POST http://localhost:8000/api/auth/token/ \
  -H 'Content-Type: application/json' \
  -d '{"username": "ali", "password": "a-long-passphrase"}'
# {"refresh": "eyJhbGciOi...", "access": "eyJhbGciOi..."}

curl -s http://localhost:8000/api/appointments/ -H "Authorization: Bearer eyJhbGciOi..."
```

> **Difference:** **Session authentication vs token or JWT authentication.** Session auth stores a random session id in a cookie, and the server looks the session up in the database or cache on every request. It is ideal for browser pages on the same domain, and it needs CSRF protection because browsers send cookies automatically. Token or JWT auth puts a credential in the `Authorization` header, which browsers do not send by themselves, so CSRF is not an issue, and mobile apps can store the token securely. DRF's built-in `TokenAuthentication` uses one random token per user stored in the database. Simple JWT uses signed tokens that the server can check without a database lookup, at the cost of harder revocation.

### Passwords

Django never stores passwords in plain text. By default it uses **PBKDF2** with SHA-256, and Django 6.1 raised the default to 1,500,000 iterations. Each stored value records the algorithm, the iterations and the salt, so Django can upgrade hashes when a user next logs in. To use **Argon2**, the algorithm recommended by OWASP (Chapter 24), install `django[argon2]` and put it first:

```python
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",      # new hashes use Argon2
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",      # old hashes still verify
]
```

Always create users with `User.objects.create_user(username, password=...)` or call `user.set_password()`, which hash the password. Assigning `user.password = "..."` stores the raw text, and nobody can log in with it.

### Permission classes

DRF ships `AllowAny`, `IsAuthenticated`, `IsAdminUser` (checks `is_staff`), `IsAuthenticatedOrReadOnly`, `DjangoModelPermissions` (uses the admin's view, add, change and delete permissions) and `DjangoObjectPermissions`. You can combine them with `&`, `|` and `~`. Writing your own takes one class:

```python
# appointments/permissions.py
from rest_framework.permissions import BasePermission


class IsDoctor(BasePermission):
    message = "Only doctors can do this."

    def has_permission(self, request, view) -> bool:              # runs for every request
        return hasattr(request.user, "doctor_profile")


class IsOwnerOrStaff(BasePermission):
    """Object-level check: the appointment's patient, its doctor, or staff."""

    def has_object_permission(self, request, view, obj) -> bool:  # runs in get_object()
        user = request.user
        if user.is_staff:
            return True
        return obj.patient.user_id == user.id or obj.doctor.user_id == user.id
```

`has_permission` runs before the view does anything. `has_object_permission` runs only when the view calls `self.get_object()` for one record: in `retrieve`, `update`, `destroy` and detail `@action` methods. It does **not** run for `list`.

> **Warning:** Object permissions do not filter lists. If `get_queryset()` returns `Appointment.objects.all()`, then `GET /api/appointments/` shows every patient's appointments to any logged-in user, even with a perfect `has_object_permission`. This is **broken object level authorisation** (BOLA), the first item in the OWASP API Security Top 10. Always scope `get_queryset()` to the current user, and treat object permissions as a second lock, not the only one.

```python
def get_queryset(self):
    user = self.request.user
    qs = Appointment.objects.select_related("doctor__user", "patient__user")
    if user.is_staff:
        return qs
    if hasattr(user, "doctor_profile"):
        return qs.filter(doctor=user.doctor_profile)      # doctors see their own diary
    if hasattr(user, "patient_profile"):
        return qs.filter(patient=user.patient_profile)    # patients see their own visits
    return qs.none()
```

With a scoped queryset, a patient who asks for another patient's appointment gets **404 Not Found**, not 403. That is deliberate: a 403 would confirm that the record exists.

> **Real-world example:** A university LMS could have students, teachers and registrars. `get_queryset()` on a `ResultViewSet` returns only the student's own results, only the results for courses a teacher teaches, or everything for the registrar. An `IsCourseTeacher` object permission guards `PATCH /api/results/{id}/`, and a custom `@action` `publish` is limited to registrars. The same three-layer pattern (authentication, scoped queryset, object permission) works for a hospital, a bank or a food delivery app.

### CORS for your front ends

When your Next.js site on `https://app.example.com` calls the API on `https://api.example.com`, the browser checks **CORS** headers (Chapter 2, and section 26.21 for FastAPI). Install `django-cors-headers`, add `"corsheaders"` to `INSTALLED_APPS`, put `"corsheaders.middleware.CorsMiddleware"` near the top of `MIDDLEWARE` (before `CommonMiddleware`), and list exact origins:

```python
CORS_ALLOWED_ORIGINS = ["https://app.example.com", "http://localhost:3000"]
```

Flutter mobile apps are not browsers and ignore CORS, but Flutter web builds are browsers and need it.

> **In one line:** Authentication finds out who the user is, permission classes decide what they may do, and a scoped `get_queryset()` makes sure each user can only ever see their own rows.

## 62.11 Async views and background tasks

### Async Django

Django supports `async def` views since version 3.1, and the ORM has async methods whose names start with `a`: `aget()`, `acreate()`, `acount()`, `aexists()`, `adelete()` and `async for` over a QuerySet.

```python
# appointments/web.py (continued)
from django.http import HttpRequest, JsonResponse

from .models import Doctor


async def doctor_count(request: HttpRequest) -> JsonResponse:
    total = await Doctor.objects.acount()
    return JsonResponse({"doctors": total})
```

Async views only help when you run Django under an ASGI server (`uvicorn config.asgi:application`) and the view spends its time waiting, for example on several external HTTP calls made at once with `httpx.AsyncClient` and `asyncio.gather` (Chapter 26). Under WSGI, Django runs each async view in a short-lived event loop, so you pay a cost and gain nothing. DRF's views are synchronous. The `adrf` package adds async DRF views if you need them.

> **Difference:** **Async Django vs FastAPI.** Both run on ASGI and can await database and network calls. FastAPI was async from day one, and its whole stack (Starlette, Pydantic, async SQLAlchemy drivers) is built for it. In Django, async support was added step by step: views, middleware and the ORM's public methods are async, but inside, much of the database layer still hands work to a thread. For a typical CRUD API the difference is small. For many long-lived connections, such as streaming AI answers, FastAPI or Django Channels is the better fit.

### The Tasks framework

Some work should not happen inside the request: sending email, generating a PDF lab report, calling a slow AI model. Django 6.0 added a built-in **Tasks framework** that gives every project the same way to define and queue background work:

```python
# appointments/tasks.py
from django.core.mail import send_mail
from django.tasks import task
from django.utils import timezone

from .models import Appointment


@task
def send_reminder(appointment_id: int) -> None:
    appt = (Appointment.objects.select_related("patient__user", "doctor__user")
            .get(pk=appointment_id))
    send_mail(
        subject="Appointment reminder",
        message=f"You see {appt.doctor} at {timezone.localtime(appt.starts_at):%H:%M on %d %b}.",
        from_email=None,                      # uses DEFAULT_FROM_EMAIL
        recipient_list=[appt.patient.user.email],
    )
```

```python
# anywhere in a view or service
result = send_reminder.enqueue(appointment_id=appointment.id)   # pass ids, not objects
```

```python
# config/settings.py
TASKS = {"default": {"BACKEND": "django.tasks.backends.immediate.ImmediateBackend"}}
MAILERS = {"default": {"BACKEND": "django.core.mail.backends.console.EmailBackend"}}
```

Django itself does not run a worker process. The two built-in backends are for development and tests: `ImmediateBackend` runs the task straight away in the same process, and `DummyBackend` only records it. In production you configure a backend that stores tasks and a worker that runs them, such as the database backend in the third-party `django-tasks` package, or you use **Celery** with Redis or RabbitMQ, which has been the standard Django task queue for years and adds retries, schedules and monitoring.

> **Common mistake:** Passing a model instance to a background task, for example `send_reminder.enqueue(appointment)`. Task arguments must be serialisable to JSON, and even when a queue accepts the object, the worker would see a stale copy from the moment of queuing. Pass the id, load the row inside the task, and handle the case where it was deleted or changed in the meantime.

> **Looking ahead:** Expect background work in Django to standardise around the Tasks API over the next few releases, the same way `CACHES` and `STORAGES` made caching and file storage swappable. Libraries such as Celery and the database-backed workers are likely to offer Tasks backends, so your `@task` functions stay the same when you change the queue. Learn the `@task` and `enqueue()` API now, and keep tasks small, idempotent and id-based so they work with any backend.

## 62.12 Flask: the micro framework

> **The problem it solved:** By 2010, Python developers who wanted something small had to choose between big frameworks like Django and a handful of tiny, unmaintained ones. **Armin Ronacher**, an Austrian developer in the **Pocoo** group, already maintained **Werkzeug** (a WSGI toolkit for requests, responses, routing and a debugger) and **Jinja2** (a template engine). Flask glued those two libraries together with a small, friendly API: decorate a function with a URL and return a response. Everything else (database, forms, auth) is left to extensions. Flask is now maintained by the **Pallets** organisation, together with Werkzeug, Jinja, Click and ItsDangerous.

> **From the past:** Flask started as an **April Fools' joke**. On 1 April 2010 Armin Ronacher published "Denied", a "micro framework" packed into a single file, with a video that mocked the fashion for tiny frameworks. Many people took it seriously and liked the idea of a small, well-designed core more than the joke. Within weeks he released Flask as a real project, built properly on Werkzeug and Jinja2. The lesson: developers were asking for a small, explicit framework, and the joke proved the demand before any serious code was written.

### A first Flask app

```bash
uv add flask "pydantic[email]" flask-sqlalchemy flask-migrate
```

```python
# hello.py
from flask import Flask, request

app = Flask(__name__)


@app.get("/hello")                 # same as @app.route("/hello", methods=["GET"])
def hello():
    name = request.args.get("name", "world")    # query string: /hello?name=Sara
    return {"message": f"Hello, {name}!"}       # a dict is returned as JSON


@app.post("/echo")
def echo():
    data = request.get_json(silent=True) or {}  # None instead of an error for bad JSON
    return {"you_sent": data}, 201              # (body, status code)
```

```bash
flask --app hello run --debug      # http://127.0.0.1:5000, reloads on save
```

### Contexts: `request`, `g` and `current_app`

`request` looks like a global variable, but each request sees its own. Flask pushes a **request context** when a request starts and an **application context** with it. Inside them, these names work:

| Name | Lives in | Holds |
|---|---|---|
| `request` | Request context | The current HTTP request: `args`, `form`, `json`, `headers`, `files` |
| `session` | Request context | A signed cookie dictionary for this browser |
| `g` | Application context | Scratch space for one request, such as the current user |
| `current_app` | Application context | The app handling this request, with its `config` |

Outside a request, for example in a test or a script, you push the context yourself with `with app.app_context():`. The famous error "Working outside of application context" means you used one of these names without a context.

> **Warning:** `--debug` turns on the **Werkzeug interactive debugger**. When an error happens, the browser shows a console where anyone can type Python code and run it on your server. It is protected by a PIN printed in the terminal, but it is meant only for your own machine. Never run `flask run --debug`, `app.run(debug=True)` or `FLASK_DEBUG=1` on a server that the internet can reach. In production, run Flask under Gunicorn with debug off.

> **From the past:** In September 2015 attackers broke into **Patreon**, the creator funding platform. The company's chief executive said the intrusion came through a **debug version of the website** that was publicly visible on a development server and held a copy of production data. The security firm **Detectify** said it had warned Patreon days earlier that one of its servers exposed a **Werkzeug debugger**, which lets anyone run code on the machine. Attackers later published about 15 GB of Patreon's data, including names, emails, private messages and source code. The lesson: a development tool on a public address is a remote shell. Keep debuggers, admin consoles and copies of production data off the open internet.

## 62.13 Structuring Flask: the app factory and blueprints

A single `hello.py` with a global `app` works for a demo. A real Flask service uses two patterns:

- The **application factory**: a function `create_app()` that builds and configures a new app. Tests can create apps with test settings, and nothing is configured at import time.
- **Blueprints**: groups of routes, error handlers and templates for one feature, registered on the app with a URL prefix. A blueprint is to Flask what an app is to Django or a module is to NestJS.

This section builds a small **LMS courses service**: list and create courses, and enrol students without exceeding the course capacity.

```text
lms-service/
├── pyproject.toml
├── migrations/              created by "flask db init" (Alembic)
├── lms/
│   ├── __init__.py          create_app(): config, extensions, blueprints
│   ├── config.py            Config and TestConfig classes
│   ├── extensions.py        db = SQLAlchemy(...), migrate = Migrate()
│   ├── models.py            Course, Enrolment (SQLAlchemy 2.0 style)
│   ├── schemas.py           Pydantic models for input validation
│   └── courses/
│       ├── __init__.py      bp = Blueprint("courses", __name__)
│       └── routes.py        the HTTP handlers
└── tests/
    ├── conftest.py          app and client fixtures
    └── test_courses.py
```

### Config and extensions

```python
# lms/config.py
import os


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-change-me")
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL", "sqlite:///lms.db")


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite://"  # in-memory database, new for every app
```

```python
# lms/extensions.py
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


db = SQLAlchemy(model_class=Base)   # created once, not yet bound to any app
migrate = Migrate()
```

Extensions are created without an app and bound later with `init_app(app)`. That is what lets one process create many apps, which the tests do.

### Models with Flask-SQLAlchemy

Flask-SQLAlchemy wraps **SQLAlchemy 2.0**, the same ORM Chapter 26 used with FastAPI, and adds a session per request and helpers such as `db.get_or_404()`.

```python
# lms/models.py
from datetime import datetime, timezone

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .extensions import db


class Course(db.Model):                        # table name "course" is generated
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    title: Mapped[str] = mapped_column(String(200))
    capacity: Mapped[int] = mapped_column(default=40)
    enrolments: Mapped[list["Enrolment"]] = relationship(
        back_populates="course", cascade="all, delete-orphan"
    )

    def to_dict(self) -> dict:
        return {"id": self.id, "code": self.code, "title": self.title,
                "capacity": self.capacity, "enrolled": len(self.enrolments)}


class Enrolment(db.Model):
    __table_args__ = (UniqueConstraint("course_id", "student_email"),)   # no double enrolment

    id: Mapped[int] = mapped_column(primary_key=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("course.id"))
    student_email: Mapped[str] = mapped_column(String(254))
    enrolled_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    course: Mapped[Course] = relationship(back_populates="enrolments")
```

Flask has no validation layer of its own, so this service uses Pydantic, exactly as FastAPI does:

```python
# lms/schemas.py
from pydantic import BaseModel, EmailStr, Field


class CourseIn(BaseModel):
    code: str = Field(min_length=3, max_length=20, pattern=r"^[A-Z]{2,4}-\d{3}$")   # e.g. CS-101
    title: str = Field(min_length=3, max_length=200)
    capacity: int = Field(default=40, ge=1, le=500)


class EnrolIn(BaseModel):
    student_email: EmailStr
```

### The blueprint

```python
# lms/courses/__init__.py
from flask import Blueprint

bp = Blueprint("courses", __name__)

from . import routes  # noqa: E402,F401  (registers the routes on bp)
```

```python
# lms/courses/routes.py
from flask import abort, request
from sqlalchemy.exc import IntegrityError

from ..extensions import db
from ..models import Course, Enrolment
from ..schemas import CourseIn, EnrolIn
from . import bp


@bp.get("/")
def list_courses():
    courses = db.session.scalars(db.select(Course).order_by(Course.code)).all()
    return {"items": [c.to_dict() for c in courses]}


@bp.post("/")
def create_course():
    data = CourseIn.model_validate(request.get_json(silent=True) or {})  # 422 on failure
    course = Course(**data.model_dump())
    db.session.add(course)
    try:
        db.session.commit()
    except IntegrityError:                     # unique code already taken
        db.session.rollback()
        abort(409, description=f"Course {data.code} already exists.")
    return course.to_dict(), 201


@bp.get("/<int:course_id>")
def get_course(course_id: int):
    return db.get_or_404(Course, course_id).to_dict()


@bp.post("/<int:course_id>/enrol")
def enrol(course_id: int):
    data = EnrolIn.model_validate(request.get_json(silent=True) or {})
    # FOR UPDATE locks the course row on PostgreSQL, so two requests
    # cannot both take the last seat. SQLite ignores it.
    course = db.session.get(Course, course_id, with_for_update=True)
    if course is None:
        abort(404)
    if len(course.enrolments) >= course.capacity:
        abort(409, description="Course is full.")
    db.session.add(Enrolment(course=course, student_email=data.student_email))
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        abort(409, description="Student is already enrolled.")
    return {"course": course.code, "student_email": data.student_email}, 201
```

### The factory

```python
# lms/__init__.py
from flask import Flask
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException

from .config import Config
from .extensions import db, migrate


def create_app(config_class: type[Config] = Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)           # bind the shared extensions to THIS app
    migrate.init_app(app, db)

    from . import models  # noqa: F401  (so Flask-Migrate can see the tables)
    from .courses import bp as courses_bp
    app.register_blueprint(courses_bp, url_prefix="/api/courses")

    @app.errorhandler(ValidationError)              # Pydantic errors → 422 JSON
    def validation_failed(err: ValidationError):
        return {"errors": err.errors(include_url=False, include_context=False)}, 422

    @app.errorhandler(HTTPException)                # abort(404/409) → JSON, not HTML
    def http_error(err: HTTPException):
        return {"error": err.name, "detail": err.description}, err.code

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app
```

Run it and create the tables with Flask-Migrate, which wraps Alembic (Chapter 26):

```bash
flask --app lms db init                              # once: creates migrations/
flask --app lms db migrate -m "courses and enrolments"   # autogenerate from the models
flask --app lms db upgrade                           # apply to the database
flask --app lms routes                               # list every URL rule
flask --app lms run --debug
```

`flask --app lms` finds the `create_app()` function in the `lms` package automatically. `flask routes` prints the URL table, with names such as `courses.enrol`, because blueprint routes are named `blueprint.function`.

> **Difference:** **Flask blueprint vs Django app.** A Django app is a full feature package with models, migrations, admin and templates that Django discovers through `INSTALLED_APPS`. A Flask blueprint is only a bundle of routes, error handlers and templates. Models, migrations and services live wherever you put them, and Flask does not discover anything you do not register yourself. That freedom is the point of Flask, but it means every Flask project has its own layout, and your team must agree on one and write it down.

> **Real-world example:** A food delivery app like foodpanda might run its main platform on another stack and still use small Flask services at the edges. One could receive payment provider webhooks: a blueprint with one route checks the signature header, stores the raw event in PostgreSQL for audit and enqueues a task to update the order. Another could wrap a Python model that predicts delivery time, with one `POST /predict` route. Small, single-purpose services like these are where Flask's minimal core is an advantage, because there is almost nothing to learn or configure beyond the one job.

> **Looking ahead:** Flask stays synchronous at heart: its `async def` views run in a thread with their own event loop, so they do not give you thousands of open connections. The Pallets team maintains **Quart**, an ASGI re-implementation of the Flask API, and has been moving shared code into "sans-IO" base classes so that the two can share more. Expect new async-first Python services to choose FastAPI or Quart, while Flask remains the steady choice for small synchronous services and the many existing Flask code bases. Learn the factory and blueprint patterns, because Quart uses the same ones.

> **In one line:** Flask is Werkzeug plus Jinja with a small API; the app factory builds configured apps on demand, blueprints group the routes, and extensions such as Flask-SQLAlchemy and Flask-Migrate add the rest.

## 62.14 Testing Django, DRF and Flask

All three frameworks work well with **pytest** (Chapter 48, section 48.11).

For Django, install `pytest-django` and point it at your settings in `pyproject.toml`:

```toml
# pyproject.toml
[tool.pytest.ini_options]
DJANGO_SETTINGS_MODULE = "config.settings"
python_files = ["test_*.py"]
```

pytest-django creates a separate test database, wraps each test in a transaction that is rolled back at the end, and gives you fixtures: `db` (allow database access), `client` (Django's test client), `admin_client`, `settings` (change a setting for one test) and `django_assert_num_queries`. DRF adds `APIClient`, whose `force_authenticate(user=...)` skips the login step so each test focuses on one behaviour. Section 62.17 shows a full DRF test file. This test pins the query count of a page, which catches N+1 regressions:

```python
# tests/test_pages.py  (the doctor fixture lives in tests/conftest.py, section 62.17)
def test_doctor_list_uses_two_queries(client, doctor, django_assert_num_queries):
    # 2 queries: COUNT(*) for the paginator, then the page with its JOINs.
    with django_assert_num_queries(2):
        response = client.get("/doctors/")
    assert response.status_code == 200
    assert b"Cardiology" in response.content
```

For Flask, the factory makes testing simple: build a fresh app with `TestConfig`, create the tables, and use Flask's test client:

```python
# tests/conftest.py
import pytest

from lms import create_app
from lms.config import TestConfig
from lms.extensions import db


@pytest.fixture
def app():
    app = create_app(TestConfig)
    with app.app_context():          # db needs an application context
        db.create_all()
        yield app
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()
```

```python
# tests/test_courses.py
def test_create_and_list_courses(client):
    res = client.post("/api/courses/", json={"code": "CS-101", "title": "Programming 1"})
    assert res.status_code == 201
    assert client.get("/api/courses/").get_json()["items"][0]["code"] == "CS-101"


def test_invalid_course_returns_422(client):
    res = client.post("/api/courses/", json={"code": "bad", "title": "x"})
    assert res.status_code == 422
    assert {e["loc"][0] for e in res.get_json()["errors"]} == {"code", "title"}


def test_course_full(client):
    client.post("/api/courses/", json={"code": "AI-200", "title": "Intro to AI", "capacity": 1})
    first = client.post("/api/courses/1/enrol", json={"student_email": "a@uni.edu.pk"})
    assert first.status_code == 201
    res = client.post("/api/courses/1/enrol", json={"student_email": "b@uni.edu.pk"})
    assert res.status_code == 409
    assert res.get_json()["detail"] == "Course is full."
```

```bash
uv run pytest -q
# ...                                                       [100%]
# 3 passed in 0.38s
```

> **Tip:** Run your Django tests against PostgreSQL in CI, not only SQLite. Partial unique indexes, `select_for_update()`, JSON queries, time zones and case-sensitive text comparisons behave differently between the two. A GitHub Actions `services: postgres:` block (Chapter 34) gives every test run a real database in a few seconds.

## 62.15 Deploying Django and Flask

The deployment ideas are the same as for NestJS and FastAPI in Chapters 33 and 35: a container image, a process manager, Nginx in front, secrets in the environment and migrations as a release step. Only the Python-specific pieces change.

### The application server

```bash
# Django, WSGI: 3 worker processes, each handling one request at a time.
gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3 --access-logfile -

# Django, ASGI: needed for async views, streaming responses or Channels.
uvicorn config.asgi:application --host 0.0.0.0 --port 8000 --workers 3

# Flask: Gunicorn can call the factory directly.
gunicorn "lms:create_app()" --bind 0.0.0.0:8000 --workers 3
```

A common starting point is two to four workers per CPU core, then measure memory and latency. Each worker is a full Python process with its own copy of your app and its own database connections.

### Static files

Django does not serve CSS and JavaScript in production. `collectstatic` copies the static files of every app, including the admin's, into `STATIC_ROOT`. Either Nginx serves that folder, or **WhiteNoise** serves it from the Django process with compression and cache headers:

```python
# config/settings.py
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# WhiteNoise goes right after SecurityMiddleware (position 1).
MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
```

User uploads (`MEDIA_ROOT`, the `default` storage) do not belong in the container, which is replaced on every deploy. Store them in object storage such as S3 with the `django-storages` package.

### Production settings and the deploy check

```python
# config/settings.py (end of file)
if PRODUCTION:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")   # Nginx terminates TLS
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30
    CSRF_TRUSTED_ORIGINS = ["https://api.example.com"]
```

Django can check your settings for you:

```bash
DJANGO_ENV=production DJANGO_SECRET_KEY='...' python manage.py check --deploy
```

It warns about anything risky it finds, such as `DEBUG` on, a short `SECRET_KEY`, missing HTTPS settings or insecure cookies. Run it in CI so a bad setting fails the build.

### A Docker image

```text
# requirements.txt
django>=6.1,<6.2
djangorestframework>=3.18
djangorestframework-simplejwt
django-filter
drf-spectacular
psycopg[binary]
gunicorn
whitenoise
```

```dockerfile
# Dockerfile
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN python manage.py collectstatic --noinput

RUN useradd --create-home appuser
USER appuser
EXPOSE 8000
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", \
     "--workers", "3", "--access-logfile", "-"]
```

A `docker-compose.yml` with a `postgres` service and this `web` service, as in Chapter 33, runs the whole stack locally. The `web` service reads `DJANGO_ENV`, `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS` and the `POSTGRES_*` variables from an `.env` file that is never committed.

Migrations run as a **release step**, once per deploy, before the new containers take traffic: `docker compose run --rm web python manage.py migrate --noinput`. Do not put `migrate` in the container's start command. With three replicas, three containers would race to migrate the same database.

> **Common mistake:** Opening a new PostgreSQL connection for every request. Django's default `CONN_MAX_AGE = 0` closes the connection at the end of each request, which costs a few milliseconds every time and can exhaust PostgreSQL's connection limit under load. Set `CONN_MAX_AGE` to a value such as 60 seconds to reuse connections per worker, or, since Django 5.1, use the built-in pool with `"OPTIONS": {"pool": True}` and `psycopg[pool]` (and keep `CONN_MAX_AGE` at 0 in that case). With many workers and servers, put PgBouncer in front of the database (Chapter 29).

> **In one line:** Run Django or Flask under Gunicorn or Uvicorn behind Nginx, serve static files with `collectstatic` and WhiteNoise, take secrets from the environment, run `check --deploy`, and migrate once per release.

## 62.16 Django, Flask, FastAPI and NestJS compared

| | Django + DRF | Flask | FastAPI (Ch. 26) | NestJS (Ch. 23 and 24) |
|---|---|---|---|---|
| Language | Python | Python | Python | TypeScript |
| Style | Batteries included, conventions | Minimal core, extensions | Minimal core, type-driven | Opinionated modules, DI |
| ORM and migrations | Django ORM, built in | SQLAlchemy + Alembic (add-ons) | SQLAlchemy + Alembic | Prisma, TypeORM, Drizzle |
| Validation | Serializers, forms | Your choice (Pydantic, marshmallow) | Pydantic from type hints | DTOs + class-validator, or Zod |
| Admin panel | Built in | Flask-Admin (add-on) | None | None |
| Auth | Users, sessions, permissions built in; JWT via Simple JWT | Flask-Login and others | You assemble it | Passport, guards |
| Async | Async views and ORM methods; DRF is sync | Async views run in threads | Native async | Native async (Node event loop) |
| API docs | drf-spectacular | flask-smorest or apiflask | Automatic OpenAPI | `@nestjs/swagger` |
| Real time | Django Channels | Flask-SocketIO | WebSockets built in | Gateways with Socket.IO |
| Best fit | Content sites, back offices, data-heavy business apps | Small services, webhooks, ML wrappers, legacy apps | Typed JSON and AI APIs | Large TypeScript backends, real-time apps |

> **Difference:** **Django vs Flask.** Django decides most things for you, so every Django project looks familiar: you know where the models, migrations, admin and settings are. That makes large teams and long-lived products faster. Flask decides almost nothing, so a small service is tiny and clear, but a large Flask app is only as organised as the team that built it. Choose Django when the product has many tables, staff users and a back office. Choose Flask when the service does one small job, or when you must fit into an existing Flask code base.

> **Difference:** **Django REST Framework vs FastAPI.** DRF sits on Django's ORM, auth and admin, so a CRUD API with permissions and a staff back office comes together very quickly. FastAPI is faster per request, async by default and driven by type hints, with automatic docs and no tie to an ORM. Pick DRF when you also want the admin and Django's ecosystem. Pick FastAPI for new typed JSON APIs, AI services and streaming, as you did for ScamShield AI.

> **Real-world example:** Look at the reader's own projects. **ScamShield AI** needs an async endpoint that calls the OpenAI API and returns a typed verdict, which suits FastAPI. **NOX** and **BloodBridge** need Socket.IO, live GPS updates and one language shared with the Next.js code, which suits NestJS. A hospital or LMS with fifty tables, staff roles, reports and a back office would be quickest in Django with DRF. A Python model that scores donor matches for BloodBridge could live in a tiny Flask or FastAPI service that the NestJS backend calls.

> **From the past:** In December 2017 Django 2.0 dropped Python 2 entirely, two years before Python 2 itself reached end of life. Django 1.11, an LTS release, was the last to support it, which gave teams a supported version to stay on while they upgraded. Many companies used the Django upgrade as the reason to finish their move to Python 3. The lesson: a framework's support policy pushes the whole ecosystem forward, so read the release and support schedule of every framework you choose, and plan upgrades instead of waiting for an emergency.

> **Looking ahead:** Django is changing its release cycle. Under the accepted DEP 20 proposal, Django 6.2, due in April 2027, is the last long-term support (LTS) release under the old scheme. From January 2028 Django plans one feature release a year, named after the year (**Django 2028**, then **Django 2029**), and each one gets three years of support, so the separate LTS label goes away. Expect the async ORM to keep growing and more features to arrive as swappable backends, like `TASKS` and `MAILERS`. For your own projects, plan one upgrade a year, run your tests with deprecation warnings switched on (`python -Wd`), and fix warnings before each upgrade instead of jumping several versions at once.

> **Looking ahead:** Python 3.13 introduced an optional **free-threaded** build without the global interpreter lock (GIL), and Python 3.14 made it officially supported, though not the default. If it becomes common, WSGI servers could run many threads truly in parallel inside one process, using far less memory than many separate worker processes. That would change how you size Django and Flask deployments. It is likely to take years, because every C extension must be checked for thread safety. Watch which of your dependencies publish free-threaded wheels, and learn the difference between processes, threads and async (Chapter 1) well enough to test it.

> **Looking ahead:** DRF's own documentation now calls it **feature-complete**, so expect mostly maintenance releases rather than big new features. Newer Django API libraries such as **Django Ninja**, which uses Pydantic and type hints in a FastAPI-like style on top of Django, are likely to keep growing for new projects. DRF will remain in a very large number of existing code bases for many years. Learn DRF well enough to maintain it, and try Django Ninja on a side project so the FastAPI style feels familiar inside Django too.

## 62.17 Putting it all together: a hospital appointments API

This section assembles the pieces into one working Django and DRF project. A clinic's patients book appointments from a Flutter app, doctors see their own diary and mark visits completed, and reception staff manage everything in the admin. The rules:

- Anyone logged in can list doctors and see a doctor's free slots for a day.
- Only patients can book, and always for themselves.
- A slot must be in the future and on the doctor's slot boundary (every 15 minutes by default).
- **No double booking**, even when two patients press "Book" for the same slot at the same moment.
- Patients see only their own appointments, doctors only theirs, staff all of them.
- Patients and staff can cancel, which frees the slot. Only doctors can mark a visit completed.

### Project layout

```text
hospital/
├── manage.py
├── pyproject.toml              pytest settings (section 62.14)
├── requirements.txt            section 62.15
├── Dockerfile                  section 62.15
├── config/
│   ├── settings.py             env settings (62.2), REST_FRAMEWORK and
│   │                           SIMPLE_JWT (62.9, 62.10), production (62.15)
│   └── urls.py                 admin, API router, JWT, schema and docs
├── accounts/
│   └── models.py               custom User (62.2)
├── appointments/
│   ├── models.py               Department, Doctor, Patient, Appointment (62.4)
│   ├── admin.py                back office for reception (62.6)
│   ├── permissions.py          IsDoctor, IsOwnerOrStaff (62.10)
│   ├── serializers.py          below
│   ├── views.py                below
│   ├── urls.py                 router
│   └── migrations/0001_initial.py
└── tests/
    ├── conftest.py             users, doctor, patients, logged-in clients
    └── test_appointments.py
```

### Two locks against double booking

Two requests for the same slot can arrive within milliseconds. If both run the check "is this slot free?" before either has saved, both see a free slot. That is a **race condition**, and an application check alone cannot stop it. The design uses two layers:

1. The serializer's `validate()` checks for a clash and returns a friendly 400 error in the normal case.
2. The database's **partial unique index** `one_booking_per_doctor_slot` (section 62.4) refuses a second booked row for the same doctor and time, whatever the application does. If the race happens, the insert fails with `IntegrityError`, and the view turns that into the same 400 error.

Because the index only covers rows with `status = 'booked'`, a cancelled appointment no longer blocks its slot.

### The serializer

```python
# appointments/serializers.py (add below DepartmentSerializer and DoctorSerializer)
from django.utils import timezone
from rest_framework import serializers

from .models import Appointment


class AppointmentSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source="doctor.user.get_full_name", read_only=True)

    class Meta:
        model = Appointment
        fields = ["id", "doctor", "doctor_name", "patient", "starts_at",
                  "reason", "status", "created_at"]
        read_only_fields = ["patient", "status", "created_at"]   # set by the server only
        validators = []  # double booking is checked in validate() and by the database

    def validate_starts_at(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError("Appointment must be in the future.")
        return value

    def validate(self, attrs):
        doctor = attrs.get("doctor", getattr(self.instance, "doctor", None))
        starts_at = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        if starts_at.second or starts_at.microsecond or starts_at.minute % doctor.slot_minutes:
            raise serializers.ValidationError(
                {"starts_at": f"Must start on a {doctor.slot_minutes}-minute boundary."}
            )
        clash = Appointment.objects.filter(
            doctor=doctor, starts_at=starts_at, status=Appointment.Status.BOOKED
        )
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError({"starts_at": "This slot is already booked."})
        return attrs
```

`validators = []` switches off the unique-together validator that `ModelSerializer` would generate from the model's constraint, so the error message and the logic come from one place, `validate()`.

### The views

```python
# appointments/views.py
from datetime import date, datetime, time, timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Appointment, Doctor
from .permissions import IsDoctor, IsOwnerOrStaff
from .serializers import AppointmentSerializer, DoctorSerializer

OPENING, CLOSING = time(9, 0), time(17, 0)


class DoctorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Doctor.objects.select_related("user", "department").order_by("id")
    serializer_class = DoctorSerializer
    filterset_fields = ["department", "specialty"]

    @action(detail=True, methods=["get"])
    def slots(self, request, pk=None):
        """GET /api/doctors/{id}/slots/?date=2026-12-10 lists free slots."""
        doctor = self.get_object()
        try:
            day = date.fromisoformat(request.query_params.get("date", ""))
        except ValueError:
            raise ValidationError({"date": "Use the format YYYY-MM-DD."})
        tz = timezone.get_current_timezone()                 # Asia/Karachi from settings
        start = datetime.combine(day, OPENING, tzinfo=tz)
        end = datetime.combine(day, CLOSING, tzinfo=tz)
        booked = set(
            doctor.appointments.filter(
                status=Appointment.Status.BOOKED, starts_at__gte=start, starts_at__lt=end
            ).values_list("starts_at", flat=True)
        )
        now, step, slot, free = timezone.now(), timedelta(minutes=doctor.slot_minutes), start, []
        while slot < end:
            if slot > now and slot not in booked:
                free.append(slot.isoformat())
            slot += step
        return Response({"doctor": doctor.id, "date": day.isoformat(), "free": free})


class AppointmentViewSet(mixins.CreateModelMixin, mixins.ListModelMixin,
                         mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """No update or delete: appointments change only through cancel and complete."""

    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrStaff]
    filterset_fields = ["status", "doctor"]

    def get_queryset(self):
        user = self.request.user
        qs = Appointment.objects.select_related("doctor__user", "patient__user")
        if user.is_staff:
            return qs
        if hasattr(user, "doctor_profile"):
            return qs.filter(doctor=user.doctor_profile)
        if hasattr(user, "patient_profile"):
            return qs.filter(patient=user.patient_profile)
        return qs.none()

    def perform_create(self, serializer):
        patient = getattr(self.request.user, "patient_profile", None)
        if patient is None:
            raise PermissionDenied("Only patients can book appointments.")
        try:
            with transaction.atomic():
                serializer.save(patient=patient)       # the patient comes from the token
        except IntegrityError:  # two requests raced for the same slot
            raise ValidationError({"starts_at": ["This slot is already booked."]})

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        appointment = self.get_object()                # scoped queryset + object permission
        if appointment.status != Appointment.Status.BOOKED:
            return Response({"detail": "Only booked appointments can be cancelled."},
                            status=status.HTTP_409_CONFLICT)
        appointment.status = Appointment.Status.CANCELLED
        appointment.save(update_fields=["status"])
        return Response(self.get_serializer(appointment).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated, IsDoctor])
    def complete(self, request, pk=None):
        appointment = self.get_object()
        appointment.status = Appointment.Status.COMPLETED
        appointment.save(update_fields=["status"])
        return Response(self.get_serializer(appointment).data)
```

Notice what the view does **not** trust. The patient is never read from the request body. The queryset hides other people's appointments. The `complete` action replaces the view's permission classes with `IsDoctor`, and the doctor must also pass `get_queryset()`, so a doctor can complete only their own patients' visits.

### URLs

```python
# appointments/urls.py
from rest_framework.routers import DefaultRouter

from .views import AppointmentViewSet, DoctorViewSet

router = DefaultRouter()
router.register("doctors", DoctorViewSet, basename="doctor")
router.register("appointments", AppointmentViewSet, basename="appointment")

urlpatterns = router.urls
```

```python
# config/urls.py
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("appointments.urls")),
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]
```

The full set of endpoints:

| Method and URL | Who | What |
|---|---|---|
| `POST /api/auth/token/` | Anyone | Log in, get access and refresh tokens |
| `GET /api/doctors/` | Logged in | List doctors, filter by `department` |
| `GET /api/doctors/{id}/slots/?date=` | Logged in | Free slots for one day |
| `GET /api/appointments/` | Logged in | Own appointments (all for staff) |
| `POST /api/appointments/` | Patients | Book a slot |
| `POST /api/appointments/{id}/cancel/` | Owner or staff | Cancel and free the slot |
| `POST /api/appointments/{id}/complete/` | That doctor | Mark the visit completed |
| `GET /api/docs/` | Logged in | Swagger UI |

### Tests

```python
# tests/conftest.py
import pytest
from rest_framework.test import APIClient

from accounts.models import User
from appointments.models import Department, Doctor, Patient


@pytest.fixture
def doctor(db):
    user = User.objects.create_user("dr_ayesha", password="x", first_name="Ayesha",
                                    last_name="Khan")
    cardio = Department.objects.create(name="Cardiology")
    return Doctor.objects.create(user=user, department=cardio, specialty="Cardiologist")


def _patient(username: str, mrn: str) -> Patient:
    user = User.objects.create_user(username, password="x")
    return Patient.objects.create(user=user, mrn=mrn, date_of_birth="1995-04-01",
                                  phone="03001234567")


@pytest.fixture
def ali(db):
    return _patient("ali", "MRN-001")


@pytest.fixture
def sara(db):
    return _patient("sara", "MRN-002")


@pytest.fixture
def api_as():
    """api_as(user) returns an APIClient already logged in as that user."""
    def make(user) -> APIClient:
        client = APIClient()
        client.force_authenticate(user=user)
        return client
    return make
```

```python
# tests/test_appointments.py
from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APIClient

from appointments.models import Appointment


def next_slot(days: int = 1):
    """A whole hour at least a day from now: always a valid future slot."""
    return (timezone.now() + timedelta(days=days)).replace(minute=0, second=0, microsecond=0)


def test_patient_books_a_free_slot(api_as, doctor, ali):
    res = api_as(ali.user).post(
        "/api/appointments/",
        {"doctor": doctor.id, "starts_at": next_slot().isoformat(), "reason": "Chest pain"},
        format="json",
    )
    assert res.status_code == 201
    assert res.data["status"] == "booked"
    assert res.data["patient"] == ali.id      # taken from the token, not from the body


def test_same_slot_cannot_be_booked_twice(api_as, doctor, ali, sara):
    body = {"doctor": doctor.id, "starts_at": next_slot().isoformat()}
    assert api_as(ali.user).post("/api/appointments/", body, format="json").status_code == 201
    second = api_as(sara.user).post("/api/appointments/", body, format="json")
    assert second.status_code == 400
    assert "starts_at" in second.data


def test_patient_cannot_see_another_patients_appointment(api_as, doctor, ali, sara):
    appt = Appointment.objects.create(doctor=doctor, patient=ali, starts_at=next_slot())
    res = api_as(sara.user).get(f"/api/appointments/{appt.id}/")
    assert res.status_code == 404             # hidden, not just forbidden


def test_cancel_frees_the_slot(api_as, doctor, ali, sara):
    slot = next_slot()
    appt = Appointment.objects.create(doctor=doctor, patient=ali, starts_at=slot)
    assert api_as(ali.user).post(f"/api/appointments/{appt.id}/cancel/").status_code == 200
    res = api_as(sara.user).post("/api/appointments/",
                                 {"doctor": doctor.id, "starts_at": slot.isoformat()},
                                 format="json")
    assert res.status_code == 201


def test_only_doctors_can_complete(api_as, doctor, ali):
    appt = Appointment.objects.create(doctor=doctor, patient=ali, starts_at=next_slot())
    assert api_as(ali.user).post(f"/api/appointments/{appt.id}/complete/").status_code == 403
    assert api_as(doctor.user).post(f"/api/appointments/{appt.id}/complete/").status_code == 200


def test_free_slots_skip_booked_ones(api_as, doctor, ali):
    day = timezone.localdate() + timedelta(days=2)
    res = api_as(ali.user).get(f"/api/doctors/{doctor.id}/slots/?date={day}")
    assert res.status_code == 200
    assert len(res.data["free"]) == 32        # 09:00 to 17:00 in 15-minute slots


def test_anonymous_requests_are_rejected(db):
    assert APIClient().get("/api/appointments/").status_code == 401
```

```bash
python manage.py makemigrations && python manage.py migrate
pytest -q
# ........                                                  [100%]
# 8 passed
```

(The eighth test is the query-count test from section 62.14.)

### Trying it by hand

```bash
python manage.py createsuperuser                 # then add a doctor and a patient in /admin/
DJANGO_DEBUG=1 python manage.py runserver

# Log in and keep the access token (jq extracts one field from JSON).
TOKEN=$(curl -s -X POST localhost:8000/api/auth/token/ \
  -H 'Content-Type: application/json' \
  -d '{"username": "ali", "password": "a-long-passphrase"}' | jq -r .access)

curl -s "localhost:8000/api/doctors/1/slots/?date=2026-12-10" -H "Authorization: Bearer $TOKEN"
# {"doctor":1,"date":"2026-12-10","free":["2026-12-10T09:00:00+05:00", ...]}

curl -s -X POST localhost:8000/api/appointments/ -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"doctor": 1, "starts_at": "2026-12-10T09:00:00+05:00", "reason": "Follow-up"}'
# {"id":1,"doctor":1,"doctor_name":"Ayesha Khan","patient":1,
#  "starts_at":"2026-12-10T09:00:00+05:00","reason":"Follow-up",
#  "status":"booked","created_at":"..."}
```

The Flutter app calls the same endpoints with Dio (Chapter 20), stores the refresh token in secure storage and sends the access token in an interceptor. A Next.js reception dashboard could use the same API, or staff could keep using the admin from section 62.6.

> **Warning:** Appointment reasons and patient details are health data, which many countries protect by law. Keep the `reason` field short and out of logs, never put patient names or MRNs in URLs (which end up in access logs), use HTTPS everywhere, give the admin only to staff who need it, keep database backups encrypted, and record who viewed or changed each record. Ask the hospital which data protection rules apply before launch, and design for them from the first migration.

The same shape works for other domains. Replace doctors with teachers and appointments with office-hour slots for a university LMS, or with delivery windows for a food delivery app: one model with a partial unique constraint, a serializer that validates the business rules, a viewset with a scoped queryset and actions for state changes, and tests for every rule.

## Django and Flask cheat sheet

| Task | Django / DRF | Flask |
|---|---|---|
| Create a project | `django-admin startproject config .` | Create `create_app()` in a package |
| Feature module | `python manage.py startapp name` | `Blueprint("name", __name__)` |
| Run in development | `python manage.py runserver` | `flask --app pkg run --debug` |
| Route | `path("doctors/<int:id>/", view)` | `@bp.get("/<int:id>")` |
| Model | `class X(models.Model)` | `class X(db.Model)` with `Mapped[...]` |
| Make migrations | `python manage.py makemigrations` | `flask --app pkg db migrate -m "..."` |
| Apply migrations | `python manage.py migrate` | `flask --app pkg db upgrade` |
| Shell | `python manage.py shell` | `flask --app pkg shell` |
| Admin user | `python manage.py createsuperuser` | (Flask-Admin, add-on) |
| Validate input | Serializer / ModelForm | Pydantic or marshmallow |
| 404 helper | `get_object_or_404(Model, pk=...)` | `db.get_or_404(Model, id)` |
| JSON response | `JsonResponse({...})` / DRF `Response` | `return {...}, 201` |
| Auth | `request.user`, permission classes | Flask-Login, `g.user` |
| Tests | `pytest-django`, `APIClient` | `app.test_client()` |
| Production server | `gunicorn config.wsgi:application` | `gunicorn "pkg:create_app()"` |
| Deploy check | `python manage.py check --deploy` | (review config by hand) |

| ORM task | Django ORM |
|---|---|
| Filter, exclude | `.filter(status="booked").exclude(reason="")` |
| OR / NOT | `Q(a=1) \| Q(b=2)`, `~Q(...)` |
| Column arithmetic | `.update(count=F("count") + 1)` |
| Group and count | `.values("day").annotate(n=Count("id"))` |
| Avoid N+1 | `select_related("fk")`, `prefetch_related("reverse")`, `fetch_mode(FETCH_PEERS)` |
| Transaction and lock | `with transaction.atomic(): Model.objects.select_for_update()...` |
| See SQL | `print(queryset.query)` |

## Chapter summary

- Django (2005) is a batteries-included framework born in a newsroom; Flask (2010) is a micro framework built on Werkzeug and Jinja; both reach the web server through WSGI or ASGI and run under Gunicorn or Uvicorn in production.
- A Django **project** holds settings and URL wiring, and **apps** hold features. Secrets and `DEBUG` come from the environment. Start every project with a custom user model.
- URL patterns map paths to **views**, and **middleware** wraps every request and response.
- **Models** define tables, fields, relations and database constraints. **QuerySets** are lazy; `__` follows relations and picks lookups; `Q`, `F`, `annotate()` and `aggregate()` build complex SQL. `select_related`, `prefetch_related` and Django 6.1's fetch modes fix N+1 queries. `transaction.atomic()` and `select_for_update()` keep multi-step writes safe.
- **Migrations** are generated with `makemigrations`, reviewed, committed and applied with `migrate`. Data migrations use historical models, and big tables change in small, backwards-compatible steps.
- The **admin** is a ready-made back office with search, filters, inlines and actions. Restrict who can reach it.
- **Templates** auto-escape output; template partials and htmx support server-rendered interactive pages; **forms** validate input, and CSRF tokens protect posts.
- **DRF** adds serializers (validation and JSON conversion), generic views, viewsets, routers, filtering, pagination, throttling and OpenAPI docs through drf-spectacular.
- **Authentication** sets `request.user` (sessions, tokens or JWT); **permissions** decide access; a scoped `get_queryset()` prevents broken object-level authorisation.
- Django supports async views and ORM methods, and Django 6.0 added a **Tasks** API for background work, run by an external worker.
- Flask apps use the **app factory**, **blueprints**, Flask-SQLAlchemy and Flask-Migrate, with Pydantic or marshmallow for validation. Never expose the Werkzeug debugger.
- Test all three with pytest. Deploy with Gunicorn or Uvicorn, WhiteNoise or Nginx for static files, `check --deploy` and migrations as a release step.
- Choose Django for data-heavy apps with staff and back offices, Flask for small services, FastAPI for typed async and AI APIs, and NestJS for large TypeScript and real-time backends.

## Key terms

| Term | Simple meaning |
|---|---|
| WSGI | The older Python standard between web servers and apps: one blocking call per request |
| ASGI | The async successor to WSGI, with support for WebSockets and streaming |
| Gunicorn / Uvicorn | Production servers that run WSGI / ASGI apps in worker processes |
| Project (Django) | The deployable site: settings, root URLs, WSGI and ASGI entry points |
| App (Django) | A feature package with its own models, views, admin and migrations |
| `manage.py` | The command-line entry point for a Django project |
| View | A function or class that turns a request into a response |
| Middleware | A layer that runs around every request and response |
| Model | A Python class that describes a database table |
| QuerySet | A lazy, chainable description of a database query |
| Lookup | An operator after `__`, such as `__gte` or `__icontains` |
| `Q` / `F` | Objects for OR/NOT conditions / for referring to a column's value in SQL |
| N+1 problem | One query for a list plus one more for each row's related data |
| `select_related` / `prefetch_related` | Load related objects with a JOIN / with one extra query per relation |
| Fetch mode | Django 6.1 setting for what happens when an unloaded field is used |
| Migration | A versioned file describing one step of schema or data change |
| Data migration | A migration that changes rows using `RunPython` and historical models |
| Admin | Django's generated back-office website for staff |
| Template partial | A named, reusable fragment inside a Django template (Django 6.0+) |
| CSRF | An attack where another site submits forms as a logged-in user; blocked by tokens |
| Serializer | DRF class that validates input and converts models to and from JSON |
| ViewSet / Router | DRF class with all actions for a resource / generator of its URLs |
| Permission class | DRF class that decides whether a request is allowed |
| Object permission | A permission check for one specific record |
| BOLA | Broken object level authorisation: seeing or changing other users' records |
| Throttling | Limiting how many requests a client can make in a period |
| App factory | A Flask function that creates and configures a new app |
| Blueprint | A Flask bundle of routes and handlers registered on an app |
| Application context | Flask state that makes `current_app` and `g` available |
| Partial unique index | A unique index that applies only to rows matching a condition |
| WhiteNoise | A package that lets Django serve its own static files efficiently |

## Exercises

1. Create a Django project with `config` as the project package and a custom user model. Run `migrate`, `createsuperuser` and `runserver`, and log in to the admin.
2. Add the `Department`, `Doctor`, `Patient` and `Appointment` models from section 62.4. Run `makemigrations` and `sqlmigrate`, and find the partial unique index in the SQL.
3. In `python manage.py shell`, create five doctors and twenty appointments. Write queries for: tomorrow's booked appointments, appointments per department, and patients with more than two visits.
4. Write a loop that prints each appointment's doctor name, count its queries with `CaptureQueriesContext`, then fix it three ways: `select_related`, `prefetch_related` where it fits, and `fetch_mode(models.FETCH_PEERS)`.
5. Add a `blood_group` field to `Patient` and write a data migration that fills it from an old `notes` field where possible. Run the migration backwards and forwards.
6. Configure the admin with search, filters, `date_hierarchy`, an inline and a bulk action. Create a "Reception" group that can change appointments but only view patients, and test it with a staff user.
7. Build the doctor list page with template inheritance, a search box and htmx. Return only the `#results` partial for htmx requests.
8. Write a `ModelSerializer` and a `ModelViewSet` for `Department`. Add filtering, ordering and pagination, and open the browsable API and `/api/docs/`.
9. Add JWT login with Simple JWT. Write a custom permission that allows only staff to create departments and everyone logged in to read them.
10. Build the Flask LMS service from section 62.13 with its tests. Add a `DELETE /api/courses/<id>/enrolments/<email>` route and a test for it.
11. Build the hospital API from section 62.17. Write a test that shows two patients cannot book the same slot, and another that proves a doctor cannot complete another doctor's appointment.
12. Containerise the hospital API with PostgreSQL. Run `check --deploy` with production settings and fix every warning you can.
13. Write a short comparison for a client: the same appointments API in Django with DRF, FastAPI and NestJS. Cover development speed, performance, hiring, the admin and real-time features, and give your recommendation for a 20-doctor clinic.

## Interview questions

> **Interview:** When would you choose Django over Flask or FastAPI?

I choose Django when the product has many related tables, staff users with roles and a need for a back office, because Django gives me the ORM, migrations, authentication, permissions and the admin in one consistent package, and every Django developer knows where things live. Examples are a hospital system, an LMS or a store's operations tools. I choose Flask for small, single-purpose services such as webhooks or a wrapper around a model, or when I must work inside an existing Flask code base. I choose FastAPI for new typed JSON APIs that are async or AI-heavy, because validation, async and OpenAPI docs come from type hints. With DRF, Django is also a strong API framework, so the admin and the ecosystem often decide it.

> **Interview:** What is the N+1 query problem in Django, and how do you find and fix it?

The ORM loads related objects lazily, so looping over a list of appointments and printing each doctor's name runs one query for the list and one or more per row. It hides in templates and serializers as well as in views. I find it with Django Debug Toolbar in development, query logging, and tests that pin the query count with `django_assert_num_queries` or `assertNumQueries`. I fix forward foreign keys and one-to-one links with `select_related`, which uses a JOIN, and reverse and many-to-many links with `prefetch_related`, which runs one extra query per relation. In Django 6.1, `fetch_mode(FETCH_PEERS)` fixes many cases automatically and `FETCH_RAISE` makes accidental lazy loads fail in tests.

> **Interview:** How do Django migrations work, and how do you run them safely in production?

`makemigrations` compares the models with the migration history and writes Python files with operations such as `AddField`, and `migrate` applies unapplied files and records them in the `django_migrations` table. The files are reviewed and committed, so every environment runs the same steps. In production I run `migrate` once as a release step, not in each container's start command. On big tables I add columns as nullable or with `db_default`, backfill in batches, then add `NOT NULL` or constraints in a later migration, create indexes with `AddIndexConcurrently`, and remove columns only after the code no longer uses them. In CI I run `makemigrations --check` to catch missing migration files.

> **Interview:** What is the difference between a DRF `Serializer` and a `ModelSerializer`, and where should validation go?

A `Serializer` declares every field and its `create()` and `update()` by hand. A `ModelSerializer` generates fields, unique validators and default `create()` and `update()` from a model, so I only list `fields`, mark server-controlled fields read-only and add custom rules. Single-field rules go in `validate_<field>()`, rules involving several fields or the database state go in `validate()`, and anything that must hold no matter what, such as uniqueness, also goes in a database constraint, because application checks can lose a race. I never use `fields = "__all__"` for writable serializers, to avoid mass assignment.

> **Interview:** How do authentication and permissions work in DRF, and how do you stop users seeing other users' data?

Authentication classes run first and set `request.user`, for example from a session cookie or a JWT in the `Authorization` header. Permission classes then decide access: `has_permission` for the whole request and `has_object_permission` when the view loads one object with `get_object()`. Unauthenticated requests get 401, and forbidden ones get 403. Object permissions do not filter lists, so the main protection is `get_queryset()` scoped to the current user, such as a patient's own appointments. Then requests for other users' records return 404, which also hides that they exist. Object permissions are a second check on top.

> **Interview:** How would you prevent two users booking the same appointment slot?

An application check alone is not enough, because two requests can both see the slot as free before either saves. I would add a database constraint: in Django, a `UniqueConstraint` on doctor and start time with a condition of `status = 'booked'`, which becomes a partial unique index in PostgreSQL, so cancelled appointments do not block the slot. The serializer still checks first to give a friendly error in the normal case, and the view wraps the save in `transaction.atomic()` and turns an `IntegrityError` from a lost race into the same 400 response. For counting limits, such as course capacity, I would lock the parent row with `select_for_update()` inside a transaction.

> **Interview:** Explain Flask's application factory and blueprints. Why use them?

An application factory is a function, usually `create_app(config)`, that creates the Flask object, loads configuration, binds extensions with `init_app` and registers blueprints. Because nothing is configured at import time, tests can build a fresh app with test settings, and one code base can run several configurations. Blueprints group the routes, error handlers and templates of one feature and are registered with a URL prefix, which keeps a growing app organised, similar to Django apps or NestJS modules. Extensions like Flask-SQLAlchemy are created once at module level and bound to each app, and code inside a request uses `current_app` instead of importing a global app.

> **Interview:** How do you deploy a Django application to production?

I build a Docker image that installs pinned dependencies, runs `collectstatic`, and starts Gunicorn with `config.wsgi:application`, or Uvicorn with the ASGI app if I need async features, as a non-root user. Nginx terminates TLS and proxies to it, and static files come from WhiteNoise or Nginx, while uploads go to object storage. All secrets and `DEBUG`, `ALLOWED_HOSTS` and database settings come from environment variables, with HTTPS, secure cookies and HSTS turned on, and `check --deploy` runs in CI. Migrations run once per release before the new version takes traffic, connections are reused with `CONN_MAX_AGE` or a pool, and I add logging, error tracking and database backups.
