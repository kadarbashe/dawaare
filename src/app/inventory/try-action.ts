export const NO_ANSWER =
  "No answer from the server. Check the connection and try again.";

/** Null when the request never got an answer, instead of a crashed page. */
export async function try_action<T>(action: Promise<T>): Promise<T | null> {
  try {
    return await action;
  } catch {
    return null;
  }
}
