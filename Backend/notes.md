# Backend Fundamentals Notes

---

## 1. Python Imports

### What does `import` mean?

```python
from config import Config
```

> Go to `config.py` → Find `Config` → Bring it here

---

### Import = Folder Structure

```python
from auth.controller.usercontroller import getall
```

This maps to:

```
auth/
 └── controller/
      └── usercontroller.py
```

**Rule:** Import path = `folder` → `file` → `object`

---

## 2. What is `__name__`?

`__name__` is a built-in variable that exists in every Python file.

### Two Cases

| Scenario | Value of `__name__` |
|---|---|
| File run directly (`python app.py`) | `"__main__"` |
| File imported (`import app`) | `"app"` |

### Why is it used?

```python
if __name__ == "__main__":
    # Run this only if file is executed directly
```

> **Meaning:** "How is this file being used?"

---

## 3. Flask App Creation

```python
app = Flask(__name__)
```

### What is Flask?
A **class**.

### What is happening?
You are creating an **object (instance)** of the Flask class.

### What does `app` do?
`app` is the main application object. It handles:
- Routes
- Config
- Extensions
- Server

---

## 4. Class → Object → Method *(Very Important)*

### Pattern

```python
something = Class()
something.method()
```

### Example

```python
db = SQLAlchemy()
db.init_app(app)
```

| Code | What it is |
|---|---|
| `SQLAlchemy` | Class |
| `db` | Object |
| `init_app()` | Method |

### Analogy

```python
car = Car()
car.start()
```

---

## 5. What is `init_app()`?

`init_app()` is a **method**, not an object.

### Purpose

```python
db.init_app(app)
```

> Attach this tool (extension) to the Flask app.

### Why is it needed?

Because `db` was created **without** an app:

```python
db = SQLAlchemy()   # No app yet
```

So later, we connect it:

```python
db.init_app(app)    # Now attached
```

> **Concept:** This is called **Lazy Initialization**.

---

## 6. Config System

Flask has a built-in config object:

```python
app.config
```

You create your own config class:

```python
class Config:
    SECRET_KEY = "key"
    SQLALCHEMY_DATABASE_URI = "sqlite:///db"
```

Then connect it to Flask:

```python
app.config.from_object(Config)
```

### Why use a Config class?
- Central settings
- Clean code
- Flexibility

---

## 7. `SECRET_KEY`

### Purpose
Secures sessions, cookies, and tokens.

### How it works

```
data + secret_key → signature
```

### What it prevents
- Tampering
- Fake sessions

### Best Practice

```python
import os
SECRET_KEY = os.getenv("SECRET_KEY")
```

---

## 8. Extensions *(Very Important)*

### What is `extensions.py`?

A file where you define **reusable objects** — outside of the app factory.

### Example

```python
db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
```

These are created first **without** an app, then attached later using `init_app()`.

> This pattern enables **Lazy Initialization** and keeps code modular.


# Backend Fundamentals Notes — Day 2

---

## 1. Terminal Commands

### `mkdir` — Make Directory

Creates a folder.

```bash
mkdir foldername
```

### `mkdir -p` — Create with Parents

Creates the directory **and** any missing parent directories.

```bash
mkdir -p modules/auth
```

> Creates `auth` folder inside `modules`. If `modules` doesn't exist yet, it creates that too.

---

### `touch` — Create Empty File

Creates an empty file. **Does not override** an existing file.

```bash
touch modules/auth/__init__.py
touch modules/auth/routes.py
```

---

## 2. Blueprint

A **Blueprint** is a way to create a mini app inside your Flask app — used to organize routes into separate modules.

---

## 3. Defining Routes

```python
@route = define endpoint + allowed HTTP methods
```

---

## 4. Running the Flask Server

```python
app.run(host="0.0.0.0", port=5000, debug=True)
```

### What does `host="0.0.0.0"` mean?

It means: **"Listen on ALL network interfaces."**

Your laptop has multiple network addresses, for example:

| Address | Type |
|---|---|
| `127.0.0.1` | Localhost (only your machine) |
| `192.168.220.39` | WiFi IP (your local network) |

### Checking your WiFi IP

```bash
ip a
```

### Advantage of `0.0.0.0`

If your laptop and phone are connected to the **same WiFi**, you can access your server from both devices using the WiFi IP address.

---

## 5. Database with SQLAlchemy

```python
from extensions import db
```

`db` is your **gateway to the database system**. It gives you access to:

```python
db.Model
db.Column
db.Integer
db.String
# ...and more
```

---

## 6. Defining Models

### User Model

```python
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    # other columns...
    details = db.relationship("UserDetails", backref="user", uselist=False)
```

### UserDetails Model

```python
class UserDetails(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    # other columns...
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
```

---

## 7. Relationships

### `backref` — Reverse Access

```python
details = db.relationship("UserDetails", backref="user")
```

With `backref`, you can navigate the relationship **from both sides**:

```python
user.details     # Forward: get details from user
details.user     # Reverse: get user from details
```

Without `backref`, `details.user` would **not work**.

---

### One-to-One vs One-to-Many

| Type | Condition | Enforcement |
|---|---|---|
| **One-to-One** | One child row per parent | `uselist=False` + `unique=True` on the FK |
| **One-to-Many** | Multiple child rows per parent | No `unique` constraint |

> **Best Practice:** Enforce one-to-one at the database level using `unique=True` on the foreign key column, not just in the controller. The database is the source of truth.

`uselist=False` → tells SQLAlchemy this is a one-to-one relationship (returns an object, not a list).

---

## 8. `__repr__` Method

Defines how a model object is displayed when printed.

### Without `__repr__`

```python
users = User.query.all()
print(users)
# Output: [<User object at 0x7f8c1234>]
```

### With `__repr__` (basic)

```python
def __repr__(self):
    return f"<User {self.username}>"

# Output: [<User ashwin>, <User john>]
```

### With `__repr__` (detailed)

```python
def __repr__(self):
    return f"<User id={self.id} username={self.username}>"

# Output: [<User id=1 username=ashwin>, <User id=2 username=john>]
```

---

## 9. Flask CLI

**CLI = Command Line Interface** — running commands from the terminal.

### Telling Flask Where Your App Is

```bash
export FLASK_APP=app:create_app
```

This is run **manually** every time you want to use Flask CLI commands (like migrations).

> **Approach:** Practice doing it manually first to understand what's happening — automate once you're comfortable.

---

## 10. `.flaskenv` — Semi-Automation

Instead of running `export` manually every time, create a `.flaskenv` file in your project root:

```
FLASK_APP=app:create_app
FLASK_ENV=development
```

Flask automatically reads this file, so you don't need to `export` manually anymore.
