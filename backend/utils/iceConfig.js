/**
 * Builds WebRTC ICE server configuration from environment variables.
 * Supports custom STUN_URLS (comma-separated) and optional TURN credentials.
 */
function getIceServers() {
  const rawStun = process.env.STUN_URLS || "stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302";
  const stunUrls = rawStun
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  const iceServers = stunUrls.length > 0 ? [{ urls: stunUrls }] : [];

  const rawTurn = process.env.TURN_URL ? String(process.env.TURN_URL).trim() : "";
  if (rawTurn) {
    const turnUrls = rawTurn
      .split(",")
      .map((u) => u.trim())
      .filter(Boolean);

    if (turnUrls.length > 0) {
      const turnConfig = { urls: turnUrls };
      if (process.env.TURN_USERNAME) turnConfig.username = process.env.TURN_USERNAME;
      if (process.env.TURN_PASSWORD) turnConfig.credential = process.env.TURN_PASSWORD;
      iceServers.push(turnConfig);
    }
  }

  return iceServers;
}

module.exports = { getIceServers };
