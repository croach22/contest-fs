# content-fs-web

# frontend

# Description

`content-fs-web` is a web application built with [Next.js](https://nextjs.org/) and [Clerk](https://clerk.com/) for authentication. This project provides user-friendly authentication features such as sign-in, sign-up, and session management, ensuring a seamless and secure user experience.

### Prerequisites

To run this project, you need the following installed on your machine:

- [Node.js](https://nodejs.org/) (v14 or later)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1.  Clone the repository:

    ```bash
    git clone '<url>'
    cd content-fs-web

    ```

2.  Install dependencies

    npm install

    # or

    yarn install

3.  Set up environment variables:

        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<your-publishable-key>
        CLERK_SECRET_KEY=<your-secret-key>
        NEXT_PUBLIC_CLERK_SIGN_IN_URL=<your-sign-in-url>
        NEXT_PUBLIC_CLERK_SIGN_UP_URL=<your-sign-up-url>
        NEXT_PUBLIC_API_V2_SERVER=<your-api-key>

4.  Start the development server:

        npm run dev
        # or
        yarn dev
