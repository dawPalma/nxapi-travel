# API Travel

This is a simple API for [a travel application](https://github.com/dawPalma/nxapi-travel).

[API Travel](https://nxapi-travel.vercel.app)

## Models

- User
- Travel
- TravelImage (Unique URLs required)

![ER Diagram](ER-diagram.png)

## Data

- users.json
- travels.json
- travel_images.json


## Endpoints

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET  /api/auth/check-status`

### Travels

- `POST   /api/travel`
- `GET    /api/travel`
- `GET    /api/travel/:id`
- `PUT    /api/travel/:id`
- `DELETE /api/travel/:id`

### Files

- `POST   /api/files/upload`

## Tech Stack

- Next.js
- Prisma
- Postgres

## Setup

1. Clone the repository

```bash
git clone https://github.com/dawPalma/nxapi-travel.git
```

2. Install dependencies

```bash
cd  nxapi-travel 
npm install
```

3. Configure DATABASE_URL in .env

```bash
cp .env.example .env
```
Edit .env file and add your DATABASE_URL

4. Set up the database

```bash
npx prisma db push
```

5. Run the seed

```bash
npm run seed
```

6. Start the development server

```bash
npm run dev
```

## Build

```bash
npm run build
npm run start
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
