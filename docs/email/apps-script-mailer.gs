/**
 * Ta'meer-e-Rekhta mailer — paste into script.google.com while signed in as
 * the organisation Gmail, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone).
 *
 * Set the secret under Project Settings > Script Properties:
 *   EMAIL_WEBHOOK_SECRET = <a long random value, same as on Render>
 */
function doPost(e) {
  var out = function (obj) {
    return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('EMAIL_WEBHOOK_SECRET');
    if (!secret || body.secret !== secret) return out({ ok: false, error: 'bad secret' });
    if (!body.to || !body.subject) return out({ ok: false, error: 'missing to/subject' });

    var options = { name: body.fromName || "Ta'meer-e-Rekhta" };
    if (body.html) options.htmlBody = body.html;
    if (body.attachments && body.attachments.length) {
      options.attachments = body.attachments.map(function (a) {
        return Utilities.newBlob(Utilities.base64Decode(a.data), a.mimeType, a.name);
      });
    }
    MailApp.sendEmail(body.to, body.subject, body.text || ' ', options);
    return out({ ok: true, remaining: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
