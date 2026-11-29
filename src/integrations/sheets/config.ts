export const DEFAULT_GAS_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbwN9h_5JVQErl-CdcDJ26HyzpXcpXxIdM4wjDo2S7Sl-pODIfIDGFcqVYJ1_mIHmRdZeQ/exec";

export function getGasWebAppUrl(): string {
  const procUrl =
    typeof process !== "undefined" && process.env ? process.env["GAS_WEB_APP_URL"] : undefined;
  const viteUrl =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env["VITE_GAS_WEB_APP_URL"] as string | undefined)
      : undefined;
  return (procUrl || viteUrl || DEFAULT_GAS_WEB_APP_URL).trim();
}
