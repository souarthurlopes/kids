import AsyncStorage from "@react-native-async-storage/async-storage";
export const kidsLockKey = "powerkids.kids-mode.v1";
export type KidsLock = { userId: string; childId: string; independent?: true };
export async function readKidsLock(): Promise<KidsLock | null> {
  const raw = await AsyncStorage.getItem(kidsLockKey);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value &&
      typeof value.userId === "string" &&
      value.userId.length > 0 &&
      typeof value.childId === "string" &&
      value.childId.length > 0
      ? {
          userId: value.userId,
          childId: value.childId,
          ...(value.independent === true ? { independent: true as const } : {}),
        }
      : null;
  } catch {
    return null;
  }
}
export async function saveKidsLock(
  userId: string,
  childId: string,
  independent = false,
) {
  await AsyncStorage.setItem(
    kidsLockKey,
    JSON.stringify({
      userId,
      childId,
      ...(independent ? { independent: true } : {}),
    }),
  );
}
