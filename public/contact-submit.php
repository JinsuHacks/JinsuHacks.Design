<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['message' => $message]);
    exit;
}

function postString(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'This endpoint only accepts form submissions.');
}

if (postString('bot-field') !== '') {
    respond(200, 'Thanks—your message has been received. We’ll be in touch soon.');
}

$name = postString('name');
$email = postString('email');
$company = postString('company');
$projectType = postString('projectType');
$budget = postString('budget');
$message = postString('message');

if (
    strlen($name) < 2 || strlen($name) > 120 ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 ||
    strlen($company) > 160 ||
    strlen($message) < 10 || strlen($message) > 5000
) {
    respond(422, 'Please check your details and make sure your project details are between 10 and 5,000 characters.');
}

$projectTypes = [
    '',
    'brand-identity',
    'digital-product',
    'web-development',
    'motion-design',
    'design-systems',
    'illustration',
    'other',
];
$budgets = ['', '10k-25k', '25k-50k', '50k-100k', '100k+', 'not-sure'];

if (!in_array($projectType, $projectTypes, true) || !in_array($budget, $budgets, true)) {
    respond(422, 'Please choose a valid project type and budget range.');
}

$configPath = dirname(__DIR__) . '/contact-config.php';
if (!is_file($configPath)) {
    error_log('Contact form is missing the server-side SMTP configuration.');
    respond(503, 'The contact form is not configured yet. Please email jinsuhacks@gmail.com directly.');
}

require $configPath;
require __DIR__ . '/vendor/autoload.php';

if (
    !defined('CONTACT_SMTP_USERNAME') ||
    !defined('CONTACT_SMTP_PASSWORD') ||
    !filter_var(CONTACT_SMTP_USERNAME, FILTER_VALIDATE_EMAIL) ||
    CONTACT_SMTP_PASSWORD === ''
) {
    error_log('Contact form SMTP configuration is incomplete.');
    respond(503, 'The contact form is not configured yet. Please email jinsuhacks@gmail.com directly.');
}

$projectLabels = [
    '' => 'Not specified',
    'brand-identity' => 'Brand Identity',
    'digital-product' => 'Digital Product Design',
    'web-development' => 'Web Development',
    'motion-design' => 'Motion & Interaction',
    'design-systems' => 'Design Systems',
    'illustration' => 'Custom Illustration',
    'other' => 'Other',
];
$budgetLabels = [
    '' => 'Not specified',
    '10k-25k' => '$5 - $10',
    '25k-50k' => '$30 - $40',
    '50k-100k' => '$50 - $100',
    '100k+' => '$100+',
    'not-sure' => 'Not sure yet',
];

$mail = new PHPMailer(true);

try {
    $mail->isSMTP();
    $mail->Host = 'smtp.gmail.com';
    $mail->SMTPAuth = true;
    $mail->Username = CONTACT_SMTP_USERNAME;
    $mail->Password = CONTACT_SMTP_PASSWORD;
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = 587;
    $mail->CharSet = PHPMailer::CHARSET_UTF8;
    $mail->setFrom(CONTACT_SMTP_USERNAME, 'JinsuHacks.Design contact form');
    $mail->addAddress('jinsuhacks@gmail.com');
    $mail->addReplyTo($email, $name);
    $mail->Subject = 'New website contact form message';
    $mail->isHTML(false);
    $mail->Body = implode("\n", [
        "Name: {$name}",
        "Email: {$email}",
        'Company: ' . ($company !== '' ? $company : 'Not provided'),
        'Project type: ' . $projectLabels[$projectType],
        'Budget: ' . $budgetLabels[$budget],
        '',
        'Project details:',
        $message,
    ]);
    $mail->send();
} catch (Throwable $error) {
    error_log('Contact form email delivery failed: ' . $error->getMessage());
    respond(502, 'We couldn’t send your message right now. Please try again or email jinsuhacks@gmail.com directly.');
}

respond(200, 'Thanks—your message has been received. We’ll be in touch soon.');
