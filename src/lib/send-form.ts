// Requests are stored by Netlify Forms and emailed to Phindi from Netlify.
// Her address lives only in the Netlify settings, never in this code.
export async function sendToPhindi(
  form: "booking" | "enquiry",
  fields: Record<string, string>,
): Promise<boolean> {
  try {
    const body = new URLSearchParams({ "form-name": form, ...fields });
    const response = await fetch("/__forms.html", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    return response.ok;
  } catch {
    return false;
  }
}
