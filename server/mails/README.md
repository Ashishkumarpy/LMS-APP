# Server Mail Templates

EJS templates used by `utils/sendMail.ts`.

## Files

- `activation-mail.ejs` - account activation code email.
- `order-confirmation.ejs` - purchase confirmation email.
- `question-reply.ejs` - course question reply notification email.

## Data Flow

Controllers pass a `data` object into `sendMail`, which renders the matching EJS template and sends the HTML through the configured SMTP provider.
