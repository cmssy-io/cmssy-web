import { delivery } from "./gateway";

export interface FormSubmitResult {
  success: boolean;
  message: string | null;
}

export async function submitForm(
  formId: string,
  data: Record<string, string>,
): Promise<FormSubmitResult> {
  const { success, message } = await delivery.forms.submit(formId, data);
  return { success, message };
}
