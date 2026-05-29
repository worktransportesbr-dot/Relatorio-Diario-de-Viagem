/**
 * Client-side integration for sending emails using Gmail API.
 */

/**
 * Encodes a blob file to Base64.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Encodes a unicode string to base64 safely.
 */
function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Builds a MIME part message with headers, HTML/Plain content, and PDF attachment.
 */
async function buildMimeMessage(
  to: string[],
  subject: string,
  bodyText: string,
  pdfBase64: string,
  pdfFilename: string
): Promise<string> {
  const boundary = 'foo_bar_boundary_rdv_sgi';
  const recipients = to.join(', ');
  
  // Safely base64 encode utf8 subject
  const escapedSubject = `=?UTF-8?B?${utf8ToBase64(subject)}?=`;

  const parts = [
    `To: ${recipients}`,
    `Subject: ${escapedSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 7bit',
    '',
    bodyText,
    '',
    `--${boundary}`,
    `Content-Type: application/pdf; name="${pdfFilename}"`,
    `Content-Disposition: attachment; filename="${pdfFilename}"`,
    'Content-Transfer-Encoding: base64',
    '',
    pdfBase64,
    '',
    `--${boundary}--`
  ];

  const fullMime = parts.join('\r\n');
  const base64Str = utf8ToBase64(fullMime);
  
  // Base64URL encoding
  return base64Str
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Sends a PDF report to selected recipients via Gmail send API.
 */
export async function sendEmailWithPdf(
  token: string,
  recipients: string[],
  subject: string,
  bodyText: string,
  pdfBlob: Blob,
  pdfFilename: string
): Promise<any> {
  try {
    const pdfBase64 = await blobToBase64(pdfBlob);
    const rawMime = await buildMimeMessage(recipients, subject, bodyText, pdfBase64, pdfFilename);

    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: rawMime,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gmail API error: ${errText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error sending GMail:', error);
    throw error;
  }
}
