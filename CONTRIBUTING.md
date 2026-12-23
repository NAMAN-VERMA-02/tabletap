# Contributing to tabletap

Pick an issue labelled [`good first issue`](https://github.com/NAMAN-VERMA-02/tabletap/labels/good%20first%20issue),
leave a comment that you are taking it, and start. You don't have to wait for a reply.
Something broke when you tried the tool? An issue saying what you ran and what you saw is just as useful as code.

## Setup

You need Node 20 or newer. MongoDB is not needed: the demo and the tests use an in-memory one.

```bash
git clone https://github.com/NAMAN-VERMA-02/tabletap
cd tabletap/server
npm install
npm test
npm run dev:demo               # API on http://localhost:5000 with a demo restaurant

# in a second terminal
cd tabletap/client
npm install
npm test
npm run dev                    # http://localhost:5173, log in as demo@tabletap.test / demo12345
```

[ARCHITECTURE.md](ARCHITECTURE.md) explains the parts and [TESTING.md](TESTING.md) says what is and isn't covered.

## Rules

- **The server never trusts the client.** Prices, totals and which restaurant a row belongs to are decided on the server.
- For a change you can see, add a before and after screenshot at phone width.
- One topic per pull request, with a test that fails without your change.
- Ask in the issue before adding a dependency.
- AI tools are fine. Say so in the pull request, and be ready to explain every line.

GitHub holds the checks on your first pull request until I approve them, so run the tests locally first.
