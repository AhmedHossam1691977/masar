const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

export const emailTemplate = ({ message, title = "Message from Masar Team" }) => {
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

  return `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${safeTitle}</title>
      </head>
      <body style="margin:0;padding:0;background:#f5f7fb;font-family:Arial,sans-serif;color:#111827;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td style="padding:24px;">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">
                <tr>
                  <td style="padding:24px 28px;border-bottom:1px solid #e5e7eb;">
                    <h1 style="margin:0;font-size:20px;line-height:1.4;color:#111827;">${safeTitle}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px;font-size:15px;line-height:1.7;color:#374151;">
                    ${safeMessage}
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 28px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
                    Masar Team
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
};

export const emailTampelet = (message) => emailTemplate({ message });

export default emailTemplate;
