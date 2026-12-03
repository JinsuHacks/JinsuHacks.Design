# JinsuHacks.Design

## Contact form on InfinityFree

The contact form sends submissions to `jinsuhacks@gmail.com` through Gmail SMTP using PHPMailer. InfinityFree's free hosting restricts PHP `mail()`, so this requires SMTP credentials.

1. Enable 2-Step Verification on the Gmail account used to send mail, then create a Google App Password. Do not use the account's normal password.
2. Copy `contact-config.example.php` to `contact-config.php` and replace the placeholder with the App Password. This file is ignored by Git.
3. Build the uploadable site with `npm run build:infinityfree`. This installs PHPMailer into the generated public assets before building.
4. Upload the **contents** of `dist/` to InfinityFree's `htdocs` directory. Put `contact-config.php` one level above `htdocs` (outside the public web root); the PHP endpoint reads it from there. Do not put SMTP credentials in `dist/` or in browser code.

If your hosting account uses a different document root, keep `contact-config.php` one directory above the deployed `contact-submit.php` document root, or update the config path in `public/contact-submit.php`.

The endpoint validates submissions server-side, uses a honeypot field for basic bot filtering, and sends errors to the form without exposing SMTP details. The Astro dev server and static preview cannot execute PHP; verify delivery after uploading to InfinityFree.
