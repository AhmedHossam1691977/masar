const DEFAULT_RESET_CODE_TTL_MINUTES = 15;

export const generateResetCode = (name = "user") => {
  const normalizedName = String(name)
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, "-")
    .replaceAll(/[^a-z0-9-]/g, "");

  return `${normalizedName || "user"}-${Date.now().toString(36)}-${Math.floor(1000 + Math.random() * 9000)}`;
};

export const getPasswordResetExpiryDate = () => {
  const configuredMinutes = Number(process.env.PASSWORD_RESET_CODE_TTL_MINUTES);
  const ttlMinutes =
    Number.isFinite(configuredMinutes) && configuredMinutes > 0
      ? configuredMinutes
      : DEFAULT_RESET_CODE_TTL_MINUTES;

  return new Date(Date.now() + ttlMinutes * 60 * 1000);
};

export const isResetCodeExpired = (expiresAt) => {
  if (!expiresAt) {
    return false;
  }

  return new Date(expiresAt).getTime() < Date.now();
};

export default generateResetCode;
