# FINDIT — Client



Frontend web application for **FINDIT**, a smart campus lost-and-found platform built to help students and staff report lost belongings, post found items, and verify ownership claims.



- **Live Application:** https://findit-ycfih.vercel.app

- **Backend API:** https://findit-server-8hhy.onrender.com

- **Server Repository:** https://github.com/villaincause/findit-server



---



## Tech Stack



- **Framework:** React (JSX) + Vite

- **HTTP Client:** Axios (with credentialed cross-origin requests)

- **Routing:** React Router

- **Deployment:** Vercel



---



## Key Features



- **Lost & Found Feeds:** Dedicated views for browsing lost and found items with real-time keyword search and category filtering (`Electronics`, `Bags`, `Jewelry`, `Accessories`, `IDs & Keys`, `Books & Other`).

- **Item Reporting:** Structured submission flow capturing item title, description, category, campus location, date occurred, image upload, and a custom ownership verification question.

- **Claim Verification:** Users can submit claims on found items by answering the reporter's verification prompt.

- **Session Authentication:** Persistent cookie-based user authentication across page reloads.



---



## Environment Variables



Create a `.env` file in the root of `findit-client`:



~~~env

VITE_API_URL=https://findit-server-8hhy.onrender.com

~~~



For local backend development, point `VITE_API_URL` to your local Express server (e.g., `http://localhost:5000`).



---



## Local Development



~~~bash

git clone https://github.com/villaincause/findit-client.git

cd findit-client

npm install

npm run dev

~~~



---



## Deployment (Vercel)



1. Import the `findit-client` repository into Vercel.

2. Add `VITE_API_URL` set to `https://findit-server-8hhy.onrender.com` (no trailing slash) under **Settings → Environment Variables**.

3. Ensure the backend's `CLIENT_URL` environment variable matches the deployed Vercel domain (`https://findit-ycfih.vercel.app`).



---



## Author



**Nahidul Islam Prince** — [GitHub](https://github.com/villaincause) · [Portfolio](https://portfolio-villain-hub.vercel.app)