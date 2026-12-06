import bcrypt from "bcryptjs";

const COST = 10;

let dummyHash: Promise<string> | null = null;
/** Hash of a throwaway value, used to equalise timing when the email is unknown. */
function getDummyHash(): Promise<string> {
  dummyHash ??= bcrypt.hash("pakka-timing-equaliser", COST);
  return dummyHash;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

export async function verifyPassword(
  plain: string,
  hash: string | null | undefined,
): Promise<boolean> {
  try {
    if (!hash) {
      await bcrypt.compare(plain, await getDummyHash());
      return false;
    }
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}
