// Netlify Forms submission-created event: customer acknowledgments for supported HBLE forms.
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  let submission;
  try { submission = JSON.parse(event.body || '{}'); }
  catch { return { statusCode: 400, body: 'Invalid JSON' }; }

  const data = submission.payload?.data || submission.data || {};
  const formName = submission.payload?.form_name || submission.form_name || data['form-name'];
  const email = String(data.email || '').trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  // Diagnostics intentionally omit email addresses, submitted content, and secrets.
  console.log('HBLE email: submission received', { formName: formName || '(missing)', hasEmail: Boolean(email), validEmail });
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let subject, message, musicSong = '', musicDownloadUrl = '';
  const approvedDownloads = {
    'Every Way': 'every-way.mp3',
    'Every Way — Slow Roll': 'every-way-slow-roll.mp3',
    'Believe': 'believe.mp3',
    '20/20 Perfect Sight': '20-20-perfect-sight.mp3',
    "Don't Be!": 'dont-be.mp3',
    'Spittin Image — Remix 2.0': 'spittin-image-remix-2.mp3'
  };

  if (formName === 'hble-music-downloads') {
    const song = String(data.song || '').trim().slice(0, 120);
    if (!validEmail || !song) {
      console.warn('HBLE email: invalid music download submission', { validEmail, hasSong: Boolean(song) });
      return { statusCode: 400, body: 'Missing download details' };
    }
    if (!Object.prototype.hasOwnProperty.call(approvedDownloads, song)) {
      console.warn('HBLE email: unsupported song title');
      return { statusCode: 400, body: 'Song unavailable for download' };
    }
    musicSong = song;
    musicDownloadUrl = 'https://hble.org/music-download.html?song=' + encodeURIComponent(song);
    subject = 'Your HBLE Music download — ' + song;
    message = 'Thank you for downloading <strong>' + escapeHtml(song) + '</strong>. We appreciate your support of HBLE Radio and independent creativity.';
  } else if (formName === 'fashion-custom-tshirts') {
    if (!validEmail) return { statusCode: 400, body: 'Missing inquiry email' };
    const apiKey = process.env.RESEND_API_KEY;
    const sender = process.env.HBLE_EMAIL_FROM;
    if (!apiKey || !sender) return { statusCode: 503, body: 'Email service not configured' };
    const fields = [
      ['Name','name'], ['Email','email'], ['Phone','phone'], ['Shirt style','style'],
      ['Color','color'], ['Sizes','sizes'], ['Total quantity','quantity'],
      ['Print placement','placement'], ['Design details','design'], ['Artwork link','artwork-link'],
      ['Needed by','needed-by'], ['Budget','budget']
    ];
    const details = fields.map(([label, key]) => label + ': ' + String(data[key] || '(not supplied)').slice(0, 2500)).join('\n');
    const send = async (payload) => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: sender, ...payload })
      });
      if (!response.ok) throw new Error('Email delivery rejected');
    };
    try {
      await send({
        to: ['bleezy@hble.org'],
        reply_to: email,
        subject: 'New HBLE Fashion custom T-shirt request',
        text: 'A customer has requested a custom T-shirt quote.\n\n' + details + '\n\nReview the submission in Netlify Forms (fashion-custom-tshirts).'
      });
      await send({
        to: [email],
        subject: 'HBLE Fashion — Custom T-shirt request received',
        text: 'Thank you for requesting a custom T-shirt quote from HBLE Fashion. We will review your idea and contact you about pricing, artwork and availability. No payment has been collected. THE HBLE TEAM | https://hble.org/fashion.html#custom-tshirts',
        html: '<div style="background:#111;color:#f5efe4;padding:32px;font-family:Arial,sans-serif"><h1 style="color:#dfbd78">HBLE FASHION</h1><h2>Your custom T-shirt request is received.</h2><p>Thank you for sharing your vision with us. We will review your idea and contact you about pricing, artwork and availability. No payment has been collected.</p><p style="color:#dfbd78">THE HBLE TEAM</p><a style="color:#dfbd78" href="https://hble.org/fashion.html#custom-tshirts">HBLE Fashion</a></div>'
      });
      return { statusCode: 200, body: 'Custom T-shirt email notifications requested' };
    } catch (error) {
      console.error('HBLE fashion email: delivery request failed', error?.name || 'Unknown error');
      return { statusCode: 502, body: 'Email delivery request failed' };
    }
  } else if (formName === 'hble-project-inquiry') {
    if (!validEmail) {
      console.warn('HBLE email: invalid project inquiry email');
      return { statusCode: 400, body: 'Missing inquiry email' };
    }
    const name = String(data.name || '').trim().slice(0, 100);
    subject = 'HBLE Studios — We received your inquiry';
    message = 'Hello' + (name ? ' ' + escapeHtml(name) : '') + ',<br><br>Thank you for contacting HBLE Studios. We received your project or support request and will review the details. Our team will follow up using the contact information you provided. This acknowledgment is not a project acceptance, quote, or payment confirmation.';
  } else {
    console.log('HBLE email: ignored unsupported form', formName || '(missing)');
    return { statusCode: 200, body: 'Ignored unsupported form' };
  }

  // Email-safe, responsive layout with HBLE's black-and-gold identity.
  const isMusic = formName === 'hble-music-downloads';
  const destination = isMusic ? 'https://hble.org/radio.html' : 'https://hble.org/';
  const cta = isMusic ? 'BACK TO HBLE RADIO' : 'EXPLORE HBLE STUDIOS';
  const downloadPanel = isMusic ? `<div style="font-size:16px;font-weight:bold;color:#f3d28a;letter-spacing:2px;margin:0 0 12px">YOUR MUSIC DOWNLOAD IS READY!</div>
<div style="font-size:23px;font-weight:bold;color:#f4c75e;background:#20170a;border:1px solid #b98a39;border-radius:10px;padding:16px;margin-bottom:20px">♫ ${escapeHtml(musicSong)}</div>
<a href="${musicDownloadUrl}" style="display:inline-block;padding:16px 24px;border-radius:24px;background:#e8bb58;color:#1a1005;font-weight:bold;text-decoration:none;margin-bottom:12px">↓ DOWNLOAD YOUR SONG</a>
<p style="font-size:12px;color:#b9ac97;line-height:1.5">If your download does not start automatically, tap the gold download button on the page.</p>` : '';
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0b0b0b;color:#f6f0e6;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#0b0b0b"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;background:#141414;border:1px solid #866a38;border-radius:14px">
<tr><td align="center" style="padding:34px 24px 20px;border-bottom:1px solid #4e3b20">
<div style="font-size:48px;color:#dfbd78;line-height:1" aria-hidden="true">&#9819;</div>
<div style="font-size:36px;font-weight:900;letter-spacing:4px;color:#dfbd78;margin-top:12px">HBLE STUDIOS</div><div style="font-size:20px;font-weight:800;letter-spacing:2px;color:#f6ead0;margin-top:10px">♫ HBLE RADIO ♫</div>
<div style="font-size:11px;letter-spacing:3px;color:#c6a76b;margin-top:8px">HUMBLE BEGINNINGS. LEGENDARY ENDINGS.</div></td></tr>
<tr><td style="padding:30px 28px 14px">
<h1 style="font-size:24px;line-height:1.3;margin:0 0 20px;color:#f8f3e9">${isMusic ? 'THANK YOU FOR SUPPORTING HBLE MUSIC!' : 'We received your inquiry.'}</h1>
<p style="font-size:16px;line-height:1.7;color:#e3d9c9;margin:0 0 26px">${message}</p>${downloadPanel}
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#d7b374;border-radius:5px"><a href="${destination}" style="display:inline-block;padding:15px 23px;color:#17120b;text-decoration:none;font-weight:bold;font-size:12px;letter-spacing:1px">${cta}</a></td></tr></table>
<p style="font-size:13px;line-height:1.6;color:#b6aa97;margin:25px 0 0">Thank you for being part of the HBLE journey.</p>
</td></tr>
<tr><td align="center" style="padding:22px 20px 30px;border-top:1px solid #4e3b20">
<p style="margin:0 0 10px;color:#d7b374;font-size:13px;font-weight:bold">THE HBLE TEAM</p>
<a href="https://hble.org" style="color:#d7b374;font-size:13px">hble.org</a>
<p style="color:#958c80;font-size:11px;line-height:1.5;margin:12px 0 0">HBLE Studios · Humble Beginnings. Legendary Endings.</p>
</td></tr></table></td></tr></table></body></html>`;

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.HBLE_EMAIL_FROM;
  if (!apiKey || !sender) {
    console.error('HBLE email: missing Resend configuration', { hasApiKey: Boolean(apiKey), hasSender: Boolean(sender) });
    return { statusCode: 503, body: 'Email service not configured' };
  }

  try {
    console.log('HBLE email: requesting Resend acknowledgment', { formName });
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: sender,
        to: [email],
        subject,
        html,
        text: formName === 'hble-music-downloads'
          ? 'Thank you for supporting HBLE Music! Your download for ' + musicSong + ' is ready: ' + musicDownloadUrl + ' . Back to HBLE Radio: https://hble.org/radio.html'
          : 'Thank you for contacting HBLE Studios. We received your inquiry and will review it. Our team will follow up using your contact information. Visit https://hble.org.'
      })
    });
    if (!response.ok) {
      console.error('HBLE email: Resend rejected request', { status: response.status, formName });
      return { statusCode: 502, body: 'Email delivery request failed' };
    }
    console.log('HBLE email: accepted by Resend for form', formName);
    return { statusCode: 200, body: 'Acknowledgment email requested' };
  } catch (error) {
    console.error('HBLE email: request failed', error?.name || 'Unknown error');
    return { statusCode: 502, body: 'Email service request failed' };
  }
};
