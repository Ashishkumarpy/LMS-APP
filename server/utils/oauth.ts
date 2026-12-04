import axios from "axios";

export interface VerifiedOAuthProfile {
  provider: "google" | "github";
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl: string;
  emailVerified: boolean;
}

export async function verifyGoogleOAuthToken(params: {
  idToken?: string;
  accessToken?: string;
}): Promise<VerifiedOAuthProfile> {
  const { idToken, accessToken } = params;

  if (idToken) {
    const { data } = await axios.get(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { timeout: 8000 }
    );

    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && data.aud !== expectedClientId) {
      throw new Error("Google token audience mismatch");
    }

    if (!data.email || data.email_verified === "false" || data.email_verified === false) {
      throw new Error("Google account email is not verified");
    }

    return {
      provider: "google",
      providerAccountId: String(data.sub),
      email: String(data.email).toLowerCase(),
      name: String(data.name || data.email.split("@")[0]),
      avatarUrl: String(data.picture || ""),
      emailVerified: true,
    };
  }

  if (accessToken) {
    const { data } = await axios.get(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 8000,
      }
    );

    if (!data.email || data.email_verified === false) {
      throw new Error("Google account email is not verified");
    }

    return {
      provider: "google",
      providerAccountId: String(data.sub),
      email: String(data.email).toLowerCase(),
      name: String(data.name || data.email.split("@")[0]),
      avatarUrl: String(data.picture || ""),
      emailVerified: true,
    };
  }

  throw new Error("Google idToken or accessToken is required");
}

export async function verifyGithubOAuthToken(
  accessToken: string
): Promise<VerifiedOAuthProfile> {
  if (!accessToken) {
    throw new Error("GitHub accessToken is required");
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "LMS-App-Server",
  };

  const { data: user } = await axios.get("https://api.github.com/user", {
    headers,
    timeout: 8000,
  });

  let email: string | undefined = user.email ? String(user.email).toLowerCase() : undefined;
  let emailVerified = false;

  try {
    const { data: emails } = await axios.get<
      Array<{ email: string; primary: boolean; verified: boolean }>
    >("https://api.github.com/user/emails", {
      headers,
      timeout: 8000,
    });

    const primaryVerified =
      emails.find((e) => e.primary && e.verified) ||
      emails.find((e) => e.verified);

    if (primaryVerified) {
      email = primaryVerified.email.toLowerCase();
      emailVerified = true;
    }
  } catch {
    // Fallback to user.email if user:email scope wasn't granted
    if (email) {
      emailVerified = true;
    }
  }

  if (!email || !emailVerified) {
    throw new Error("GitHub account does not have a verified email");
  }

  return {
    provider: "github",
    providerAccountId: String(user.id),
    email,
    name: String(user.name || user.login || email.split("@")[0]),
    avatarUrl: String(user.avatar_url || ""),
    emailVerified: true,
  };
}
