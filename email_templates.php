<?php
/**
 * Shared HTML email templates for BikeZone.
 * Inline CSS only — required for consistent rendering across email clients.
 */

function site_base_url() {
    return rtrim(env('SITE_URL', 'https://bikezone.com'), '/');
}

/**
 * Wraps inner HTML content in the shared BikeZone branded shell
 * (dark header with logo, content card, footer with links/social/unsubscribe note).
 */
function render_email_shell($preheader, $contentHtml, $footerNote = '') {
    $siteUrl = site_base_url();
    $year = date('Y');
    $footerNoteHtml = $footerNote !== ''
        ? '<p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#8a8a93;">' . $footerNote . '</p>'
        : '';

    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>BikeZone</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0d10;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <!-- preheader (hidden preview text) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{$preheader}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d0d10;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#17171c;border-radius:14px;overflow:hidden;border:1px solid #2a2a32;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1b1b21,#0d0d10);padding:28px 32px;text-align:center;border-bottom:2px solid #e8b84b;">
              <span style="font-size:24px;font-weight:800;letter-spacing:1px;color:#f4f4f6;">Bike<span style="color:#e8b84b;">Zone</span></span>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:36px 32px;color:#e6e6ea;">
              {$contentHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px 32px;border-top:1px solid #2a2a32;text-align:center;">
              <p style="margin:0;font-size:13px;color:#9a9aa2;">Ride far. Ride safe.<br>— Team BikeZone</p>
              <p style="margin:14px 0 0;font-size:12px;">
                <a href="{$siteUrl}/index.html" style="color:#e8b84b;text-decoration:none;margin:0 8px;">Home</a>|
                <a href="{$siteUrl}/bikes.html" style="color:#e8b84b;text-decoration:none;margin:0 8px;">Bikes</a>|
                <a href="{$siteUrl}/contact.html" style="color:#e8b84b;text-decoration:none;margin:0 8px;">Contact</a>
              </p>
              <p style="margin:14px 0 0;font-size:11px;color:#5f5f68;">© {$year} BikeZone. All rights reserved.</p>
              {$footerNoteHtml}
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}

/**
 * OTP email (used for signup verification, login OTP, and resend).
 */
function render_otp_email($fullName, $otp, $context = 'signup') {
    $name = htmlspecialchars($fullName ?: 'there', ENT_QUOTES, 'UTF-8');

    $intro = match ($context) {
        'login'  => "we received a request to sign you in to your BikeZone account.",
        'resend' => "here's the new one-time password you asked us to resend.",
        default  => "thanks for joining BikeZone! We're excited to have you in the garage.",
    };

    $otpDigits = htmlspecialchars($otp, ENT_QUOTES, 'UTF-8');

    $content = <<<HTML
      <p style="margin:0 0 4px;font-size:20px;font-weight:700;color:#f4f4f6;">Hi {$name}, 👋</p>
      <p style="margin:12px 0 24px;font-size:15px;line-height:1.7;color:#c7c7cf;">
        {$intro} Use the code below to verify it's really you. It's valid for the next
        <strong style="color:#e8b84b;">10 minutes</strong>.
      </p>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <span style="display:inline-block;padding:16px 36px;background:linear-gradient(135deg,#e8b84b,#b8912f);border-radius:10px;font-size:32px;font-weight:800;letter-spacing:8px;color:#17171c;">
              {$otpDigits}
            </span>
          </td>
        </tr>
      </table>

      <p style="margin:0 0 8px;font-size:14px;line-height:1.7;color:#c7c7cf;">
        Never share this code with anyone — BikeZone will never ask for it over phone, chat, or email.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.7;color:#8a8a93;">
        Didn't request this? You can safely ignore this email.
      </p>
HTML;

    return render_email_shell('Your BikeZone one-time password', $content);
}

/**
 * Post-verification / account-created welcome email (pure greeting, no OTP).
 */
function render_welcome_email($fullName) {
    $name = htmlspecialchars($fullName ?: 'there', ENT_QUOTES, 'UTF-8');
    $siteUrl = site_base_url();

    $content = <<<HTML
      <p style="margin:0 0 4px;font-size:20px;font-weight:700;color:#f4f4f6;">Welcome aboard, {$name}! 🏍️</p>
      <p style="margin:12px 0 24px;font-size:15px;line-height:1.7;color:#c7c7cf;">
        Your BikeZone account is verified and ready to ride. From here you can browse the latest bikes,
        compare models, book test drives, and track your orders — all in one place.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0">
        <tr>
          <td style="border-radius:8px;background:linear-gradient(135deg,#e8b84b,#b8912f);">
            <a href="{$siteUrl}/bikes.html" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#17171c;text-decoration:none;">Explore Bikes →</a>
          </td>
        </tr>
      </table>
HTML;

    return render_email_shell('Welcome to BikeZone — your account is ready', $content);
}

/**
 * Newsletter subscription confirmation with a featured article.
 * Articles are pulled from the site's "From The Blog" section so the email
 * reflects real, current content.
 */
function get_newsletter_articles() {
    $siteUrl = site_base_url();
    return [
        [
            'title'   => "5 Tips to Extend Your Bike's Engine Life",
            'excerpt' => 'Simple maintenance habits — regular oil changes, chain lubrication, coolant checks, and gentle warm-ups — that save you real money on repairs down the line.',
            'image'   => $siteUrl . '/images/blog1.jpg',
            'date'    => 'July 10, 2026',
            'link'    => $siteUrl . '/index.html#blog',
        ],
        [
            'title'   => 'Electric vs Petrol: Which Should You Buy in 2026?',
            'excerpt' => 'A practical cost and performance comparison for city riders — running costs, charging vs refuelling, and resale value, broken down side by side.',
            'image'   => $siteUrl . '/images/blog2.jpg',
            'date'    => 'July 3, 2026',
            'link'    => $siteUrl . '/index.html#blog',
        ],
        [
            'title'   => 'Monsoon Riding Checklist Every Rider Needs',
            'excerpt' => 'Stay safe and keep your bike in top shape through the rainy season with this pre-ride and post-ride checklist.',
            'image'   => $siteUrl . '/images/blog3.jpg',
            'date'    => 'June 28, 2026',
            'link'    => $siteUrl . '/index.html#blog',
        ],
    ];
}

function render_newsletter_email($alreadyRegistered = false) {
    $articles = get_newsletter_articles();
    // Feature the newest article, chosen deterministically by day so re-subscribers
    // occasionally see fresh picks without needing extra state.
    $featured = $articles[intval(date('z')) % count($articles)];
    $siteUrl = site_base_url();

    $title = htmlspecialchars($featured['title'], ENT_QUOTES, 'UTF-8');
    $excerpt = htmlspecialchars($featured['excerpt'], ENT_QUOTES, 'UTF-8');
    $image = htmlspecialchars($featured['image'], ENT_QUOTES, 'UTF-8');
    $date = htmlspecialchars($featured['date'], ENT_QUOTES, 'UTF-8');
    $link = htmlspecialchars($featured['link'], ENT_QUOTES, 'UTF-8');

    $greeting = $alreadyRegistered
        ? "Good to see you again! You're already part of the BikeZone family — here's what's new on the blog this week."
        : "Thanks for subscribing! You're now on the list for the latest bikes, spare-part deals, and seasonal discounts. To kick things off, here's a read from the BikeZone blog:";

    $content = <<<HTML
      <p style="margin:0 0 4px;font-size:20px;font-weight:700;color:#f4f4f6;">Welcome to the BikeZone Newsletter 📬</p>
      <p style="margin:12px 0 26px;font-size:15px;line-height:1.7;color:#c7c7cf;">{$greeting}</p>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#1e1e25;border-radius:12px;overflow:hidden;border:1px solid #2a2a32;">
        <tr>
          <td>
            <img src="{$image}" alt="{$title}" width="536" style="display:block;width:100%;height:auto;max-height:260px;object-fit:cover;">
          </td>
        </tr>
        <tr>
          <td style="padding:20px 22px 24px;">
            <span style="font-size:12px;color:#e8b84b;letter-spacing:0.5px;text-transform:uppercase;">{$date}</span>
            <h2 style="margin:8px 0 10px;font-size:19px;line-height:1.4;color:#f4f4f6;">{$title}</h2>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.7;color:#b3b3bb;">{$excerpt}</p>
            <a href="{$link}" style="display:inline-block;padding:11px 22px;font-size:13px;font-weight:700;color:#17171c;background:linear-gradient(135deg,#e8b84b,#b8912f);border-radius:7px;text-decoration:none;">Read Full Article →</a>
          </td>
        </tr>
      </table>

      <p style="margin:26px 0 0;font-size:13px;line-height:1.7;color:#8a8a93;">
        We'll drop into your inbox occasionally with new arrivals, offers, and stories from the road.
      </p>
HTML;

    return render_email_shell(
        'New from the BikeZone blog + your subscription is confirmed',
        $content,
        'You are receiving this because you subscribed to BikeZone updates at ' . htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8') . '.'
    );
}
