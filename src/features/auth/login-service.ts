/**
 * The one file that knows how somebody proves who they are. There is no login
 * server yet, so nothing here sends anything. While developing, every step can
 * be walked through: Google lets you straight in, and any six digits are a
 * good code but 000000. A built site leaves both out, because nobody should
 * wait for an email that is not coming: there an address alone is enough, as it
 * was before. Connect a server by filling in these three and setting `ready`.
 */
const ready = process.env.NODE_ENV !== "production";

export const loginService = {
  /** Google's button and the emailed code are only shown when they work. */
  google: ready,
  codes: ready,

  async withGoogle(): Promise<{ email: string }> {
    return { email: "google@player.local" };
  },
  async sendCode(email: string): Promise<void> {
    void email;
  },
  async checkCode(email: string, code: string): Promise<boolean> {
    void email;
    return code !== "000000";
  },
};
