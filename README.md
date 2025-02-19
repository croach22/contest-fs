# content-fs-web

# frontend

# Description

`content-fs-web` is a web application built with [Next.js](https://nextjs.org/) and [Clerk](https://clerk.com/) for authentication. This project provides user-friendly authentication features such as sign-in, sign-up, and session management, ensuring a seamless and secure user experience.

### Prerequisites

To run this project, you need the following installed on your machine:

- [Node.js](https://nodejs.org/) (v18 or later)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1.  Clone the repository:

    ```bash
    git clone '<url>'
    cd content-fs-web

    ```

2.  Install dependencies

    `npm install`

3.  Set up environment variables:

        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<your-publishable-key>
        CLERK_SECRET_KEY=<your-secret-key>
        NEXT_PUBLIC_CLERK_SIGN_IN_URL=<your-sign-in-url>
        NEXT_PUBLIC_CLERK_SIGN_UP_URL=<your-sign-up-url>
        NEXT_PUBLIC_API_V2_SERVER=<your-api-key>

4.  Start the development server:

        `npm run dev`

### Considerations

- We are migrating the services from src/app/api/services to the new format src/services. This is a work in progress, but if new endpoints need to be added, please respect the folders.service.ts format.

- We are migrating to SSR for the initial load of the pages. If new pages are added, consider using the new service format to fetch the data (migrate the deprecated services if needed).

- Creating new contexts should only be necessary if there's a need of global JSX components (check src/contexts/upload.context.tsx for an example) or if there's logic that needs to run in every client side page (check src/contexts/auth.context.tsx). If you need to store global state, please add a new store to the RootStore.
