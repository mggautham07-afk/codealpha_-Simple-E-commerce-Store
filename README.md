# Roz: a simple e-commerce store

A small online shop with product listings, a cart, accounts and order processing.

- **Frontend:** HTML, CSS and JavaScript, with no framework
- **Backend:** Node.js with Express
- **Database:** SQLite, using the version built into Node.js

## Run it

You need Node.js 22.13 or newer.

```
npm install
npm start
```

Open http://localhost:3000. The first start creates the database at `data/store.db` and adds 12 sample products.

To use the admin page, register an account on the site, then run this with your own email:

```
npm run make-admin you@example.com
```

Refresh the site and an **Admin** link appears in the header.

## Features

| Feature | How it works |
| --- | --- |
| Product listing | Search, category filter and sorting |
| Product details | Description, material, size and live stock |
| Shopping cart | Saved in the browser, so it works before login |
| Registration and login | Passwords are stored as salted scrypt hashes, and the login cookie cannot be read by JavaScript |
| Checkout | Address form with validation, cash on delivery |
| Order processing | Placed, processing, shipped, delivered. An admin moves each order forward |
| Cancelling | Customers can cancel until processing starts, and the stock is returned |

## How an order is placed

1. The browser sends only product ids, quantities and the address.
2. The server reads prices and stock from the database, so a changed price in the browser has no effect.
3. Saving the order and reducing the stock happen in one transaction. If any item is short, nothing is saved.

## Project structure

```
server/
  index.js          starts the server
  app.js            Express setup and error handling
  db.js             tables and first-run data
  auth.js           passwords, sessions, login checks
  seed-data.js      the sample products
  routes/           auth, products, orders and admin APIs
public/             HTML pages, CSS, JavaScript, images, font
scripts/            make-admin command
test/               API tests
```

## Database tables

| Table | Holds |
| --- | --- |
| `users` | Name, email, password hash, admin flag |
| `sessions` | Who is logged in, and until when |
| `products` | Name, category, price, stock, details, picture |
| `orders` | Customer, delivery address, total, status |
| `order_items` | Products in each order, with the price paid |

## API

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/products?search=&category=&sort=` | Anyone |
| GET | `/api/products/:id` | Anyone |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Anyone |
| GET | `/api/auth/me` | Anyone |
| GET, POST | `/api/orders` | Logged in |
| GET | `/api/orders/:id` | The customer who placed it |
| POST | `/api/orders/:id/cancel` | The customer who placed it |
| GET | `/api/admin/orders` | Admin |
| PATCH | `/api/admin/orders/:id` | Admin |

## Tests

```
npm test
```

The tests use a temporary database, so your store data is not touched.

## Not included

There is no online payment, no password reset and no page for editing products.
