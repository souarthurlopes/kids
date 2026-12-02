export const usernamePattern = /^[a-z0-9][a-z0-9._]{2,23}$/;
export const normalizeUsername = (name: string) => name.trim().toLowerCase();
export const validChildPassword = (password: unknown): password is string =>
  typeof password === "string" &&
  password.length >= 8 &&
  password.length <= 128;
export const validId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value);
export type ChildAccessInfo = {
  username: string;
  state: "pending" | "active" | "blocked" | "resetting";
  created_at: string;
};
