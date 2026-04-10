exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ ok: false, error: "Method Not Allowed" })
    };
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_FROM_PHONE;

  if (!accountSid || !authToken || !fromPhone) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        ok: false,
        error: "Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_FROM_PHONE"
      })
    };
  }

  try {
    const payload = JSON.parse(event.body || "{}");
    const to = payload.to || process.env.TWILIO_DEFAULT_TO;
    const message = payload.message || "GravidCare alert";

    if (!to) {
      return {
        statusCode: 400,
        body: JSON.stringify({ ok: false, error: "Missing destination phone number" })
      };
    }

    const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const form = new URLSearchParams({
      To: to,
      From: fromPhone,
      Body: message
    });

    const twilioRes = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: form.toString()
      }
    );

    const twilioData = await twilioRes.json();

    if (!twilioRes.ok) {
      return {
        statusCode: twilioRes.status,
        body: JSON.stringify({
          ok: false,
          error: twilioData.message || "Twilio API error",
          details: twilioData
        })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, sid: twilioData.sid, status: twilioData.status })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ ok: false, error: err.message || "Unknown error" })
    };
  }
};
