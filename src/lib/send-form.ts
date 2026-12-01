// Requests go to Phindi's inbox through FormSubmit. The address below is a
// private alias FormSubmit issues after activation, so her email address is
// never written on the site.
export const formSubmitAlias = "PHINDI_FORMSUBMIT_ALIAS";

export async function sendToPhindi(
  subject: string,
  fields: Record<string, string>,
): Promise<boolean> {
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${formSubmitAlias}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: subject,
        _template: "table",
        _captcha: "false",
        ...fields,
      }),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: string | boolean };
    return result.success === true || result.success === "true";
  } catch {
    return false;
  }
}
